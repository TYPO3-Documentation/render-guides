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
use phpDocumentor\Guides\Compiler\NodeTransformer;
use phpDocumentor\Guides\Nodes\Inline\InlineNodeInterface;
use phpDocumentor\Guides\Nodes\Inline\LinkInlineNode;
use phpDocumentor\Guides\Nodes\Inline\NewlineInlineNode;
use phpDocumentor\Guides\Nodes\Inline\PlainTextInlineNode;
use phpDocumentor\Guides\Nodes\Inline\WhitespaceInlineNode;
use phpDocumentor\Guides\Nodes\InlineCompoundNode;
use phpDocumentor\Guides\Nodes\Node;
use phpDocumentor\Guides\Nodes\SectionNode;
use Psr\Log\LoggerInterface;
use T3Docs\Typo3DocsTheme\Settings\Typo3DocsThemeSettings;

use function array_map;
use function explode;
use function in_array;
use function strtolower;
use function trim;

/**
 * Base class for opt-in, per-section heading lint rules (see #1157).
 *
 * The base owns the cross-cutting concerns shared by every heading rule:
 * the opt-in gate (the `lint` theme setting, default off), the SectionNode
 * filtering and the warning channel. Subclasses only implement checkSection()
 * and name themselves in getRuleName(), which `lint_skip_rules` refers to.
 *
 * Linting is intentionally opt-in and warning-only: render-guides renders
 * third-party extension documentation whose authors we cannot reliably reach,
 * so a rule must never break or reject a render unless the caller explicitly
 * enables linting and passes --fail-on-log.
 *
 * @implements NodeTransformer<SectionNode>
 */
abstract class AbstractHeadingLintTransformer implements NodeTransformer
{
    /**
     * Stands for a literal, text role or link. A private-use character: it is
     * no letter, and no manual can list it as a phrase or a word.
     */
    private const PLACEHOLDER = "\u{E000}";

    public function __construct(
        protected readonly Typo3DocsThemeSettings $themeSettings,
        protected readonly LoggerInterface $logger,
    ) {}

    final public function enterNode(Node $node, CompilerContextInterface $compilerContext): Node
    {
        if ($node instanceof SectionNode && $this->isLintEnabled()) {
            $this->checkSection($node, $compilerContext);
        }

        return $node;
    }

    final public function leaveNode(Node $node, CompilerContextInterface $compilerContext): Node
    {
        return $node;
    }

    final public function supports(Node $node): bool
    {
        return $node instanceof SectionNode;
    }

    final public function getPriority(): int
    {
        // Read-only pass; ordering relative to other transformers is irrelevant.
        return 1000;
    }

    abstract protected function checkSection(SectionNode $section, CompilerContextInterface $compilerContext): void;

    /** The name a manual lists in `lint_skip_rules` to switch this rule off. */
    abstract public function getRuleName(): string;

    protected function isLintEnabled(): bool
    {
        if (!$this->themeSettings->isEnabled('lint')) {
            return false;
        }

        $skipped = array_map(
            static fn(string $name): string => strtolower(trim($name)),
            explode(',', $this->themeSettings->getSettings('lint_skip_rules', '')),
        );

        return !in_array($this->getRuleName(), $skipped, true);
    }

    /**
     * The words of a heading that its author wrote as prose.
     *
     * Inline literals, text roles and the text of links stand for code, names
     * or other pages, so a rule about wording must not read them. Each such
     * node becomes a placeholder word that no rule matches, so the position of
     * the remaining words, the first word above all, stays as written.
     */
    protected function getProseText(SectionNode $section): string
    {
        $text = '';
        foreach ($section->getTitle()->getChildren() as $child) {
            $text .= $this->proseOf($child);
        }

        return $text;
    }

    private function proseOf(InlineNodeInterface $node): string
    {
        if ($node instanceof PlainTextInlineNode) {
            return $node->toString();
        }

        if ($node instanceof WhitespaceInlineNode || $node instanceof NewlineInlineNode) {
            return ' ';
        }

        if ($node instanceof InlineCompoundNode && !$node instanceof LinkInlineNode) {
            $text = '';
            foreach ($node->getChildren() as $child) {
                $text .= $this->proseOf($child);
            }

            return $text;
        }

        return self::PLACEHOLDER;
    }
}
