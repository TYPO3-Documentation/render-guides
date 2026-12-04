<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Nodes\Inline;

use phpDocumentor\Guides\Nodes\Inline\InlineNode;

/**
 * The issue a ":privateissue:" role names, kept as information about the
 * page and not shown to the reader.
 *
 * Its templates are empty, and toString() is empty too, so that the issue
 * does not show up where a text is reused as plain text either: a headline
 * in the menu, the search index or llms.txt.
 */
final class PrivateIssueInlineNode extends InlineNode
{
    public const TYPE = 'privateissue';

    /**
     * @param int|null $issue the issue number, null when the role did not
     *                        name a valid one
     */
    public function __construct(private readonly ?int $issue)
    {
        parent::__construct(self::TYPE, $issue === null ? '' : (string)$issue);
    }

    public function getIssue(): ?int
    {
        return $this->issue;
    }

    public function toString(): string
    {
        return '';
    }
}
