<?php

declare(strict_types=1);

/**
 * This file is part of phpDocumentor.
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 *
 * @link https://phpdoc.org
 */

namespace T3Docs\Typo3DocsTheme\Compiler\NodeTransformers;

use phpDocumentor\Guides\Compiler\CompilerContextInterface;
use phpDocumentor\Guides\Nodes\SectionNode;

use function sprintf;

/**
 * Opt-in heading lint rule (#1157): warns when a heading skips a level, for
 * example a level-3 heading directly inside a level-1 section.
 *
 * The parser gives each title the level of its adornment style in the order
 * the styles first appear, and nests a deeper section directly into the
 * current one, however much deeper it is. A skip therefore shows in the tree
 * as a child section more than one level below its parent, and the page
 * renders an <h3> right after an <h1>.
 */
final class SkippedHeadingLevelLintTransformer extends AbstractHeadingLintTransformer
{
    public function getRuleName(): string
    {
        return 'skipped-heading-level';
    }

    protected function checkSection(SectionNode $section, CompilerContextInterface $compilerContext): void
    {
        $level = $section->getTitle()->getLevel();

        foreach ($section->getChildren() as $child) {
            if (!$child instanceof SectionNode) {
                continue;
            }

            $childLevel = $child->getTitle()->getLevel();
            if ($childLevel <= $level + 1) {
                continue;
            }

            $this->logger->warning(
                sprintf(
                    'Heading "%s" skips a heading level: it is level %d inside the level-%d heading "%s".',
                    $child->getTitle()->toString(),
                    $childLevel,
                    $level,
                    $section->getTitle()->toString(),
                ),
                $compilerContext->getLoggerInformation(),
            );
        }
    }
}
