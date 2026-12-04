<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Tests\Unit\TextRoles;

use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use phpDocumentor\Guides\Nodes\Inline\PlainTextInlineNode;
use phpDocumentor\Guides\RestructuredText\Parser\DocumentParserContext;
use Psr\Log\LoggerInterface;
use T3Docs\Typo3DocsTheme\TextRoles\PrivateIssueTextRole;

/**
 * A private issue is named, never linked: the reader could not open the link.
 */
#[CoversClass(PrivateIssueTextRole::class)]
final class PrivateIssueTextRoleTest extends TestCase
{
    public function testIsCalledPrivateissue(): void
    {
        $role = new PrivateIssueTextRole($this->createStub(LoggerInterface::class));

        self::assertSame('privateissue', $role->getName());
        self::assertSame([], $role->getAliases());
    }

    #[DataProvider('issueNumbers')]
    public function testNamesTheIssueWithoutLinkingIt(string $content, string $expected): void
    {
        $logger = $this->createMock(LoggerInterface::class);
        $logger->expects(self::never())->method('warning');

        $node = $this->process(new PrivateIssueTextRole($logger), $content);

        self::assertInstanceOf(PlainTextInlineNode::class, $node);
        self::assertSame($expected, $node->getValue());
    }

    /** @return iterable<string, array{string, string}> */
    public static function issueNumbers(): iterable
    {
        yield 'an issue number' => ['123456', '(This changelog entry refers to the private security issue #123456)'];
        yield 'surrounding blanks' => [' 98765 ', '(This changelog entry refers to the private security issue #98765)'];
    }

    #[DataProvider('invalidContent')]
    public function testWarnsAndLeavesTheNumberOutWhenThereIsNone(string $content): void
    {
        $logger = $this->createMock(LoggerInterface::class);
        $logger->expects(self::once())
            ->method('warning')
            ->with(
                'Expected a positive integer as private issue number. Found ' . $content,
                ['rst-file' => 'test.rst'],
            );

        $node = $this->process(new PrivateIssueTextRole($logger), $content);

        self::assertInstanceOf(PlainTextInlineNode::class, $node);
        self::assertSame('(This changelog entry refers to a private security issue)', $node->getValue());
    }

    /** @return iterable<string, array{string}> */
    public static function invalidContent(): iterable
    {
        yield 'text' => ['abc'];
        yield 'zero' => ['0'];
        yield 'negative' => ['-5'];
        yield 'leading zero' => ['0123'];
        yield 'number followed by text' => ['123abc'];
        yield 'with a hash' => ['#123456'];
        yield 'a URL' => ['https://forge.typo3.org/issues/99508'];
        yield 'empty' => [''];
    }

    private function process(PrivateIssueTextRole $role, string $content): mixed
    {
        $context = $this->createStub(DocumentParserContext::class);
        $context->method('getLoggerInformation')->willReturn(['rst-file' => 'test.rst']);

        return $role->processNode($context, 'privateissue', $content, $content);
    }
}
