<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Tests\Unit\Compiler;

use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use phpDocumentor\Guides\Compiler\CompilerContext;
use phpDocumentor\Guides\Nodes\Inline\HyperLinkNode;
use phpDocumentor\Guides\Nodes\Inline\PlainTextInlineNode;
use phpDocumentor\Guides\Nodes\InlineCompoundNode;
use phpDocumentor\Guides\Nodes\ParagraphNode;
use phpDocumentor\Guides\Nodes\ProjectNode;
use phpDocumentor\Guides\Nodes\SectionNode;
use phpDocumentor\Guides\Nodes\TitleNode;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\RemovePrivateIssueParagraphsTransformer;
use T3Docs\Typo3DocsTheme\Nodes\Inline\PrivateIssueInlineNode;

/**
 * ":privateissue:" renders nothing, so a paragraph that holds nothing else
 * would render as an empty one.
 */
#[CoversClass(RemovePrivateIssueParagraphsTransformer::class)]
final class RemovePrivateIssueParagraphsTransformerTest extends TestCase
{
    #[DataProvider('paragraphsWithoutVisibleContent')]
    public function testRemovesAParagraphThatHoldsOnlyPrivateIssues(ParagraphNode $paragraph): void
    {
        self::assertNull($this->transform($paragraph));
    }

    /** @return iterable<string, array{ParagraphNode}> */
    public static function paragraphsWithoutVisibleContent(): iterable
    {
        yield 'a single private issue' => [self::paragraph(new PrivateIssueInlineNode(123456))];
        yield 'one without a valid number' => [self::paragraph(new PrivateIssueInlineNode(null))];
        yield 'two separated by blanks' => [self::paragraph(
            new PrivateIssueInlineNode(1),
            new PlainTextInlineNode(" \n"),
            new PrivateIssueInlineNode(2),
        )];
    }

    #[DataProvider('paragraphsWithVisibleContent')]
    public function testKeepsAParagraphThatHoldsMore(ParagraphNode $paragraph): void
    {
        self::assertSame($paragraph, $this->transform($paragraph));
    }

    /** @return iterable<string, array{ParagraphNode}> */
    public static function paragraphsWithVisibleContent(): iterable
    {
        yield 'text only' => [self::paragraph(new PlainTextInlineNode('Lorem ipsum'))];
        yield 'blanks only, which is not ours to remove' => [self::paragraph(new PlainTextInlineNode(' '))];
        yield 'text before the private issue' => [self::paragraph(
            new PlainTextInlineNode('Lorem ipsum '),
            new PrivateIssueInlineNode(123456),
        )];
        yield 'text after the private issue' => [self::paragraph(
            new PrivateIssueInlineNode(123456),
            new PlainTextInlineNode(' Lorem ipsum'),
        )];
        yield 'a link beside the private issue' => [self::paragraph(
            new HyperLinkNode('forge#1', 'https://forge.typo3.org/issues/1'),
            new PrivateIssueInlineNode(123456),
        )];
    }

    public function testSupportsOnlyParagraphs(): void
    {
        $transformer = new RemovePrivateIssueParagraphsTransformer();

        self::assertTrue($transformer->supports(self::paragraph(new PrivateIssueInlineNode(1))));
        self::assertFalse($transformer->supports(new SectionNode(new TitleNode(InlineCompoundNode::getPlainTextInlineNode('Title'), 1, 'title'))));
    }

    private function transform(ParagraphNode $paragraph): ?ParagraphNode
    {
        $transformer = new RemovePrivateIssueParagraphsTransformer();
        $context = new CompilerContext(new ProjectNode());

        $entered = $transformer->enterNode($paragraph, $context);
        self::assertSame($paragraph, $entered);

        $result = $transformer->leaveNode($paragraph, $context);
        self::assertTrue($result === null || $result instanceof ParagraphNode);

        return $result;
    }

    private static function paragraph(PlainTextInlineNode|PrivateIssueInlineNode|HyperLinkNode ...$inline): ParagraphNode
    {
        return new ParagraphNode([new InlineCompoundNode($inline)]);
    }
}
