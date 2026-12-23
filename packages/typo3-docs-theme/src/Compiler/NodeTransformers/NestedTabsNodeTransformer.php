<?php

declare(strict_types=1);

namespace T3Docs\Typo3DocsTheme\Compiler\NodeTransformers;

use phpDocumentor\Guides\Compiler\CompilerContextInterface;
use phpDocumentor\Guides\Compiler\NodeTransformer;
use phpDocumentor\Guides\Nodes\Node;
use phpDocumentor\Guides\RestructuredText\Nodes\TabsNode;

/**
 * Marks tabs inside of tabs, so that the template can show the second level differently.
 *
 * @implements NodeTransformer<TabsNode>
 */
final class NestedTabsNodeTransformer implements NodeTransformer
{
    public function enterNode(Node $node, CompilerContextInterface $compilerContext): Node
    {
        return $node;
    }

    // On leave, as withOptions() returns a copy and the tabs inside have to be marked before it
    public function leaveNode(Node $node, CompilerContextInterface $compilerContext): Node
    {
        $parent = $compilerContext->getShadowTree()->getParent();
        while ($parent !== null) {
            if ($parent->getNode() instanceof TabsNode) {
                return $node->withOptions(['nested' => true]);
            }
            $parent = $parent->getParent();
        }

        return $node;
    }

    public function supports(Node $node): bool
    {
        return $node instanceof TabsNode;
    }

    public function getPriority(): int
    {
        // After DirectiveProcessPass, which creates the tabs
        return 90;
    }
}
