<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Compiler\NodeTransformers;

use phpDocumentor\Guides\Compiler\CompilerContextInterface;
use phpDocumentor\Guides\Compiler\NodeTransformer;
use phpDocumentor\Guides\Nodes\CompoundNode;
use phpDocumentor\Guides\Nodes\Inline\PlainTextInlineNode;
use phpDocumentor\Guides\Nodes\Node;
use phpDocumentor\Guides\Nodes\ParagraphNode;
use T3Docs\Typo3DocsTheme\Nodes\Inline\PrivateIssueInlineNode;

/**
 * Drops a paragraph that holds nothing but ":privateissue:" roles.
 *
 * The role renders nothing, so a changelog entry that puts it on a line of
 * its own would otherwise leave an empty paragraph behind. Within a sentence
 * the role simply disappears and the paragraph stays.
 *
 * @implements NodeTransformer<ParagraphNode>
 */
final class RemovePrivateIssueParagraphsTransformer implements NodeTransformer
{
    public function enterNode(Node $node, CompilerContextInterface $compilerContext): Node
    {
        return $node;
    }

    public function leaveNode(Node $node, CompilerContextInterface $compilerContext): ?Node
    {
        return $this->holdsOnlyPrivateIssues($node) === true ? null : $node;
    }

    /**
     * True when the node holds a private issue and nothing visible, false when
     * it holds something visible, null when it holds nothing at all.
     */
    private function holdsOnlyPrivateIssues(Node $node): ?bool
    {
        if ($node instanceof PrivateIssueInlineNode) {
            return true;
        }
        if ($node instanceof PlainTextInlineNode) {
            return trim($node->getValue()) === '' ? null : false;
        }
        if (!$node instanceof CompoundNode) {
            return false;
        }

        $found = null;
        foreach ($node->getChildren() as $child) {
            if (!$child instanceof Node) {
                return false;
            }
            $result = $this->holdsOnlyPrivateIssues($child);
            if ($result === false) {
                return false;
            }
            $found ??= $result;
        }

        return $found;
    }

    public function supports(Node $node): bool
    {
        return $node instanceof ParagraphNode;
    }

    public function getPriority(): int
    {
        return 1000;
    }
}
