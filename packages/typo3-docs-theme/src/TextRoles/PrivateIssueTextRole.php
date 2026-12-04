<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\TextRoles;

use phpDocumentor\Guides\Nodes\Inline\InlineNodeInterface;
use phpDocumentor\Guides\RestructuredText\Parser\DocumentParserContext;
use phpDocumentor\Guides\RestructuredText\TextRoles\TextRole;
use Psr\Log\LoggerInterface;
use T3Docs\Typo3DocsTheme\Nodes\Inline\PrivateIssueInlineNode;

/**
 * Names an issue that cannot be linked to, ":privateissue:`123456`".
 *
 * Security fixes are tracked in a private issue tracker. A changelog entry
 * that documents one still wants to record which issue it refers to, but a
 * link like the one ":issue:" makes would lead the reader to a page they are
 * not allowed to see. The role is therefore meta information only: it renders
 * nothing, and a paragraph that holds nothing else is dropped, see
 * RemovePrivateIssueParagraphsTransformer.
 */
final class PrivateIssueTextRole implements TextRole
{
    final public const NAME = 'privateissue';

    public function __construct(
        private readonly LoggerInterface $logger,
    ) {}

    public function getName(): string
    {
        return self::NAME;
    }

    /** @inheritDoc */
    public function getAliases(): array
    {
        return [];
    }

    public function processNode(
        DocumentParserContext $documentParserContext,
        string $role,
        string $content,
        string $rawContent,
    ): InlineNodeInterface {
        $issue = trim($content);
        if (preg_match('/^[1-9][0-9]*$/', $issue) !== 1) {
            $this->logger->warning(
                sprintf('Expected a positive integer as private issue number. Found %s', $content),
                $documentParserContext->getLoggerInformation(),
            );
            return new PrivateIssueInlineNode(null);
        }

        return new PrivateIssueInlineNode((int)$issue);
    }
}
