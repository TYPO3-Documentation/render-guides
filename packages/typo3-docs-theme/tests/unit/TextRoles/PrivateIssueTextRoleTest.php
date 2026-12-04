<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Tests\Unit\TextRoles;

use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use phpDocumentor\Guides\RestructuredText\Parser\DocumentParserContext;
use Psr\Log\LoggerInterface;
use T3Docs\Typo3DocsTheme\Nodes\Inline\PrivateIssueInlineNode;
use T3Docs\Typo3DocsTheme\TextRoles\PrivateIssueTextRole;

/**
 * A private issue is kept as meta information: it is neither linked, the reader
 * could not open the link, nor shown.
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
    public function testKeepsTheIssueWithoutShowingIt(string $content, int $expected): void
    {
        $logger = $this->createMock(LoggerInterface::class);
        $logger->expects(self::never())->method('warning');

        $node = $this->process(new PrivateIssueTextRole($logger), $content);

        self::assertInstanceOf(PrivateIssueInlineNode::class, $node);
        self::assertSame($expected, $node->getIssue());
        self::assertSame('', $node->toString());
    }

    /** @return iterable<string, array{string, int}> */
    public static function issueNumbers(): iterable
    {
        yield 'an issue number' => ['123456', 123456];
        yield 'surrounding blanks' => [' 98765 ', 98765];
    }

    #[DataProvider('invalidContent')]
    public function testWarnsWhenThereIsNoIssueNumber(string $content): void
    {
        $logger = $this->createMock(LoggerInterface::class);
        $logger->expects(self::once())
            ->method('warning')
            ->with(
                'Expected a positive integer as private issue number. Found ' . $content,
                ['rst-file' => 'test.rst'],
            );

        $node = $this->process(new PrivateIssueTextRole($logger), $content);

        self::assertInstanceOf(PrivateIssueInlineNode::class, $node);
        self::assertNull($node->getIssue());
        self::assertSame('', $node->toString());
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
