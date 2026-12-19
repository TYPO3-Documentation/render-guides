<?php

declare(strict_types=1);

use phpDocumentor\Guides\Compiler\CompilerContextInterface;
use phpDocumentor\Guides\Nodes\CollectionNode;
use phpDocumentor\Guides\Nodes\InlineCompoundNode;
use phpDocumentor\Guides\Nodes\Inline\EmphasisInlineNode;
use phpDocumentor\Guides\Nodes\Inline\HyperLinkNode;
use phpDocumentor\Guides\Nodes\Inline\LiteralInlineNode;
use phpDocumentor\Guides\Nodes\Inline\PlainTextInlineNode;
use phpDocumentor\Guides\Nodes\SectionNode;
use phpDocumentor\Guides\Nodes\TitleNode;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use Psr\Log\AbstractLogger;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\LintDiscouragedPhrasesTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\SentenceCaseHeadingLintTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\SkippedHeadingLevelLintTransformer;
use T3Docs\Typo3DocsTheme\Settings\Typo3DocsThemeSettings;

final class HeadingLintTransformersTest extends TestCase
{
    /**
     * @param array<string, string> $settings
     */
    #[Test]
    #[DataProvider('sentenceCaseProvider')]
    public function sentenceCaseRuleFlagsTitleCaseHeadings(array $settings, string $heading, bool $expectWarning): void
    {
        $logger = self::spyLogger();
        $transformer = new SentenceCaseHeadingLintTransformer(new Typo3DocsThemeSettings($settings), $logger);
        $transformer->enterNode(self::section($heading), self::createMock(CompilerContextInterface::class));

        self::assertCount($expectWarning ? 1 : 0, $logger->warnings);
    }

    /**
     * @return iterable<string, array{array<string, string>, string, bool}>
     */
    public static function sentenceCaseProvider(): iterable
    {
        yield 'sentence case is fine' => [['lint' => 'true'], 'Installing the extension manager', false];
        yield 'title case is flagged' => [['lint' => 'true'], 'Installing the Extension Manager', true];
        yield 'single capitalized word is allowed' => [['lint' => 'true'], 'Working with Fluid', false];
        yield 'acronyms are not flagged' => [['lint' => 'true'], 'Configuring TYPO3 and API access', false];
        yield 'camel case identifiers are not flagged' => [['lint' => 'true'], 'Using the ViewHelper base class', false];
        yield 'default proper nouns are allowed' => [['lint' => 'true'], 'Using Composer and Docker together', false];
        yield 'custom allow list is honoured' => [['lint' => 'true', 'lint_heading_allowed_words' => 'Foo, Bar'], 'The Foo and Bar widgets', false];
        yield 'single word heading' => [['lint' => 'true'], 'Installation', false];
        yield 'punctuation does not hide a word' => [['lint' => 'true'], 'Installing the Extension Manager?', true];
        yield 'word before a colon counts' => [['lint' => 'true'], 'Configuring the Extension Manager: basic setup', true];
        yield 'non-ASCII capitals count' => [['lint' => 'true'], 'Die Übersicht Über alles', true];
        yield 'allow list matches non-ASCII words' => [['lint' => 'true', 'lint_heading_allowed_words' => 'Übersicht, Über'], 'Die Übersicht Über alles', false];
        yield 'disabled by default' => [[], 'Installing the Extension Manager', false];
    }

    /**
     * @param array<string, string> $settings
     * @param list<int>             $childLevels
     */
    #[Test]
    #[DataProvider('skippedLevelProvider')]
    public function skippedLevelRuleFlagsChildSectionsTooDeep(array $settings, int $level, array $childLevels, int $expectedWarnings): void
    {
        $logger = self::spyLogger();
        $transformer = new SkippedHeadingLevelLintTransformer(new Typo3DocsThemeSettings($settings), $logger);

        $section = self::section('Parent heading', $level);
        foreach ($childLevels as $childLevel) {
            $section->addChildNode(self::section('Child heading', $childLevel));
        }
        $transformer->enterNode($section, self::createMock(CompilerContextInterface::class));

        self::assertCount($expectedWarnings, $logger->warnings);
    }

    /**
     * @return iterable<string, array{array<string, string>, int, list<int>, int}>
     */
    public static function skippedLevelProvider(): iterable
    {
        yield 'next level is fine' => [['lint' => 'true'], 1, [2, 2], 0];
        yield 'two levels deeper is flagged' => [['lint' => 'true'], 1, [3], 1];
        yield 'each skipping child is flagged' => [['lint' => 'true'], 2, [3, 4, 5], 2];
        yield 'no child sections' => [['lint' => 'true'], 1, [], 0];
        yield 'disabled by default' => [[], 1, [3], 0];
    }

    #[Test]
    public function skippedLevelRuleFindsSectionsInsideOtherNodes(): void
    {
        $logger = self::spyLogger();
        $transformer = new SkippedHeadingLevelLintTransformer(new Typo3DocsThemeSettings(['lint' => 'true']), $logger);

        $section = self::section('Parent heading', 1);
        $section->addChildNode(new CollectionNode([self::section('Included heading', 3)]));
        $transformer->enterNode($section, self::createMock(CompilerContextInterface::class));

        self::assertCount(1, $logger->warnings);
    }

    #[Test]
    public function sentenceCaseRuleIgnoresLiteralsAndLinkTexts(): void
    {
        $logger = self::spyLogger();
        $transformer = new SentenceCaseHeadingLintTransformer(new Typo3DocsThemeSettings(['lint' => 'true']), $logger);

        $context = self::createMock(CompilerContextInterface::class);
        $transformer->enterNode(self::inlineSection([
            new PlainTextInlineNode('Setting the '),
            new LiteralInlineNode('Allow Self Signed'),
            new PlainTextInlineNode(' option'),
        ]), $context);
        $transformer->enterNode(self::inlineSection([
            new PlainTextInlineNode('Read '),
            new HyperLinkNode([new PlainTextInlineNode('Site Handling Basics')], 'https://example.org'),
            new PlainTextInlineNode(' first'),
        ]), $context);

        self::assertCount(0, $logger->warnings);
    }

    #[Test]
    public function sentenceCaseRuleReadsEmphasisedWordsAndKeepsTheFirstWordAfterALiteral(): void
    {
        $logger = self::spyLogger();
        $transformer = new SentenceCaseHeadingLintTransformer(new Typo3DocsThemeSettings(['lint' => 'true']), $logger);

        $context = self::createMock(CompilerContextInterface::class);
        $transformer->enterNode(self::inlineSection([
            new PlainTextInlineNode('Installing the '),
            new EmphasisInlineNode([new PlainTextInlineNode('Extension Manager')]),
        ]), $context);
        $transformer->enterNode(self::inlineSection([
            new LiteralInlineNode('composer'),
            new PlainTextInlineNode(' Settings Manager'),
        ]), $context);

        self::assertCount(2, $logger->warnings);
    }

    #[Test]
    public function discouragedPhraseInsideALiteralIsNotReported(): void
    {
        $logger = self::spyLogger();
        $transformer = new LintDiscouragedPhrasesTransformer(new Typo3DocsThemeSettings(['lint' => 'true']), $logger);

        $transformer->enterNode(self::inlineSection([
            new PlainTextInlineNode('The value '),
            new LiteralInlineNode('Non-Composer mode'),
        ]), self::createMock(CompilerContextInterface::class));

        self::assertCount(0, $logger->warnings);
    }

    #[Test]
    public function anEllipsisPhraseDoesNotMatchALiteral(): void
    {
        $logger = self::spyLogger();
        $transformer = new LintDiscouragedPhrasesTransformer(new Typo3DocsThemeSettings(['lint' => 'true', 'lint_discouraged_phrases' => '…']), $logger);

        $transformer->enterNode(self::inlineSection([
            new PlainTextInlineNode('Setting the '),
            new LiteralInlineNode('foo'),
            new PlainTextInlineNode(' option'),
        ]), self::createMock(CompilerContextInterface::class));

        self::assertCount(0, $logger->warnings);
    }

    /**
     * @param array<string, string> $settings
     */
    #[Test]
    #[DataProvider('skipRulesProvider')]
    public function aManualCanSkipSingleRules(array $settings, bool $expectSentenceCase, bool $expectSkippedLevel): void
    {
        $logger = self::spyLogger();
        $themeSettings = new Typo3DocsThemeSettings($settings);
        $context = self::createMock(CompilerContextInterface::class);

        new SentenceCaseHeadingLintTransformer($themeSettings, $logger)->enterNode(self::section('Installing the Extension Manager'), $context);
        $sentenceCaseWarnings = count($logger->warnings);

        $parent = self::section('Parent heading', 1);
        $parent->addChildNode(self::section('Child heading', 3));
        new SkippedHeadingLevelLintTransformer($themeSettings, $logger)->enterNode($parent, $context);

        self::assertSame($expectSentenceCase ? 1 : 0, $sentenceCaseWarnings);
        self::assertSame($expectSkippedLevel ? 1 : 0, count($logger->warnings) - $sentenceCaseWarnings);
    }

    /**
     * @return iterable<string, array{array<string, string>, bool, bool}>
     */
    public static function skipRulesProvider(): iterable
    {
        yield 'nothing skipped' => [['lint' => 'true'], true, true];
        yield 'one rule skipped' => [['lint' => 'true', 'lint_skip_rules' => 'sentence-case'], false, true];
        yield 'list with spaces and case' => [['lint' => 'true', 'lint_skip_rules' => ' Skipped-Heading-Level , sentence-case '], false, false];
        yield 'unknown name skips nothing' => [['lint' => 'true', 'lint_skip_rules' => 'no-such-rule'], true, true];
    }

    /**
     * @param list<\phpDocumentor\Guides\Nodes\Inline\InlineNodeInterface> $children
     */
    private static function inlineSection(array $children, int $level = 2): SectionNode
    {
        return new SectionNode(new TitleNode(new InlineCompoundNode($children), $level, 'heading-id'));
    }

    private static function section(string $heading, int $level = 2): SectionNode
    {
        return new SectionNode(new TitleNode(new InlineCompoundNode([new PlainTextInlineNode($heading)]), $level, 'heading-id'));
    }

    private static function spyLogger(): AbstractLogger
    {
        return new class () extends AbstractLogger {
            /** @var list<string> */
            public array $warnings = [];

            /** @param mixed[] $context */
            public function log($level, string|Stringable $message, array $context = []): void
            {
                if ($level === 'warning') {
                    $this->warnings[] = (string) $message;
                }
            }
        };
    }
}
