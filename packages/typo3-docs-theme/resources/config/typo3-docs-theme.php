<?php

declare(strict_types=1);

use Brotkrueml\TwigCodeHighlight\Extension as CodeHighlight;
use Symfony\Component\DependencyInjection\Loader\Configurator\ContainerConfigurator;
use Symfony\Component\HttpClient\Retry\GenericRetryStrategy;
use Symfony\Component\HttpClient\RetryableHttpClient;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use T3Docs\Typo3DocsTheme\Api\TerService;
use T3Docs\Typo3DocsTheme\Api\Typo3ApiService;
use T3Docs\Typo3DocsTheme\Changelog\ChangelogEntry;
use T3Docs\Typo3DocsTheme\Changelog\ChangelogReferences;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\AttachFileObjectsToFileTextRoleTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckEntryFileNameNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckDuplicateAnchorsNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckHeadlineAnchorsNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckConfvalFieldsNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckInterlinkShortcodeNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CheckLinkTextNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CodeInHeadlineNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\RemovePrivateIssueParagraphsTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\TableCellDirectivesTransformer;
use T3Docs\Typo3DocsTheme\ConfvalFields\ConfvalFields;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CollectFileObjectsTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CollectTypoScriptOptionsTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CollectViewHelpersTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\DescribeFluidViewHelpersTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\DescribeTypoScriptTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\CollectPrefixLinkTargetsTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\ConfvalMenuNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\LintDiscouragedPhrasesTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\MissingAnchorHeadingLintTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\RedirectsNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\SentenceCaseHeadingLintTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\RemoveInterlinkSelfReferencesFromCrossReferenceNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\ReplacePermalinksNodeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\SortMenuEntriesByToctreeTransformer;
use T3Docs\Typo3DocsTheme\Compiler\NodeTransformers\Typo3TalkNodeTransformer;
use T3Docs\Typo3DocsTheme\Directives\ConfvalMenuDirective;
use T3Docs\Typo3DocsTheme\Directives\DirectoryTreeDirective;
use T3Docs\Typo3DocsTheme\Directives\FigureDirective;
use T3Docs\Typo3DocsTheme\Directives\ImageDirective;
use T3Docs\Typo3DocsTheme\Directives\GlossaryDirective;
use T3Docs\Typo3DocsTheme\Directives\GroupTabDirective;
use T3Docs\Typo3DocsTheme\Directives\CodeBlockDirective;
use T3Docs\Typo3DocsTheme\Directives\IncludeDirective;
use T3Docs\Typo3DocsTheme\Directives\IndexEntriesDirective;
use T3Docs\Typo3DocsTheme\Directives\LiteralincludeDirective;
use T3Docs\Typo3DocsTheme\Directives\VisibleLinesOption;
use T3Docs\Typo3DocsTheme\CodeFolding\FoldedLines;
use T3Docs\Typo3DocsTheme\CodeFolding\HtmlLineFolder;
use T3Docs\Typo3DocsTheme\Twig\CodeFoldingExtension;
use T3Docs\Typo3DocsTheme\Twig\PhpCodeExtension;
use T3Docs\Typo3DocsTheme\Directives\MainMenuJsonDirective;
use T3Docs\Typo3DocsTheme\Directives\RawDirective;
use T3Docs\Typo3DocsTheme\Directives\SiteSetSettingsDirective;
use T3Docs\Typo3DocsTheme\Directives\T3FieldListTableDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3DeprecatedDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3ApiClassDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3FileDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3TalkDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3VersionAddedDirective;
use T3Docs\Typo3DocsTheme\Directives\Typo3VersionChangedDirective;
use T3Docs\Typo3DocsTheme\Directives\ViewHelperDirective;
use T3Docs\Typo3DocsTheme\Directives\YoutubeDirective;
use T3Docs\Typo3DocsTheme\EventListeners\AddThemeSettingsToProjectNode;
use T3Docs\Typo3DocsTheme\ExtensionLinks\ExtensionLinks;
use T3Docs\Typo3DocsTheme\Deployment\DeploymentMode;
use T3Docs\Typo3DocsTheme\EventListeners\CopyResources;
use T3Docs\Typo3DocsTheme\EventListeners\IgnoreLocalizationsFolders;
use T3Docs\Typo3DocsTheme\EventListeners\InterlinkShortcodeFromComposer;
use T3Docs\Typo3DocsTheme\EventListeners\NavigationTitleAnchorSetter;
use T3Docs\Typo3DocsTheme\EventListeners\OriginalFileNameSetter;
use T3Docs\Typo3DocsTheme\EventListeners\SourceLintListener;
use T3Docs\Typo3DocsTheme\EventListeners\TestingModeActivator;
use T3Docs\Typo3DocsTheme\Lint\SkippedHeadingLevelSourceRule;
use T3Docs\Typo3DocsTheme\Inventory\DefaultInterlinkParser;
use T3Docs\Typo3DocsTheme\Inventory\DefaultInventoryUrlBuilder;
use T3Docs\Typo3DocsTheme\Inventory\InterlinkParserInterface;
use T3Docs\Typo3DocsTheme\Inventory\InventoryUrlBuilderInterface;
use T3Docs\Typo3DocsTheme\Inventory\Typo3InventoryRepository;
use T3Docs\Typo3DocsTheme\Inventory\Typo3VersionService;
use T3Docs\Typo3DocsTheme\Parser\ExtendedInterlinkParser;
use T3Docs\Typo3DocsTheme\Parser\Productions\FieldList\CheckHeadlineAnchorsFieldListItemRule;
use T3Docs\Typo3DocsTheme\Parser\Productions\FieldList\CheckLinkTextFieldListItemRule;
use T3Docs\Typo3DocsTheme\Parser\Productions\FieldList\EditOnGitHubFieldListItemRule;
use T3Docs\Typo3DocsTheme\Parser\Productions\FieldList\TemplateFieldListItemRule;
use T3Docs\Typo3DocsTheme\Permalinks\Permalinks;
use T3Docs\Typo3DocsTheme\ReferenceResolvers\FileReferenceResolver;
use T3Docs\Typo3DocsTheme\ReferenceResolvers\ObjectsInventory\ExternalFileObjects;
use T3Docs\Typo3DocsTheme\ReferenceResolvers\ObjectsInventory\ObjectInventory;
use T3Docs\Typo3DocsTheme\Renderer\ChangelogJsonRenderer;
use T3Docs\Typo3DocsTheme\Renderer\DecoratingPlantumlRenderer;
use T3Docs\Typo3DocsTheme\Renderer\FilesJsonRenderer;
use T3Docs\Typo3DocsTheme\ManualsIndex\ManualsIndex;
use T3Docs\Typo3DocsTheme\Renderer\MainMenuJsonRenderer;
use T3Docs\Typo3DocsTheme\Renderer\NodeRenderer\MainMenuJsonDocumentRenderer;
use T3Docs\Typo3DocsTheme\Renderer\PageFiles;
use T3Docs\Typo3DocsTheme\ClassIndex\ClassIndex;
use T3Docs\Typo3DocsTheme\ClassIndex\UseStatements;
use T3Docs\Typo3DocsTheme\ConfvalIndex\ConfvalIndex;
use T3Docs\Typo3DocsTheme\ConfvalVersions\ConfvalVersions;
use T3Docs\Typo3DocsTheme\Search\SearchFacets;
use T3Docs\Typo3DocsTheme\Renderer\ConfvalIndexJsonRenderer;
use T3Docs\Typo3DocsTheme\Renderer\ClassIndexJsonRenderer;
use T3Docs\Typo3DocsTheme\Renderer\LlmsTxtRenderer;
use T3Docs\Typo3DocsTheme\Renderer\SitemapXmlRenderer;
use T3Docs\Typo3DocsTheme\Renderer\TocJsonRenderer;
use T3Docs\Typo3DocsTheme\Renderer\PreRenderers\CardImagePreNodeRenderer;
use T3Docs\Typo3DocsTheme\Renderer\ViewHelpersJsonRenderer;
use T3Docs\Typo3DocsTheme\TypoScriptReference\ExternalTypoScript;
use T3Docs\Typo3DocsTheme\TypoScriptReference\LocalTypoScript;
use T3Docs\Typo3DocsTheme\ViewHelperIndex\ExternalViewHelpers;
use T3Docs\Typo3DocsTheme\ViewHelperIndex\LocalViewHelpers;
use T3Docs\Typo3DocsTheme\ViewHelperIndex\ViewHelperIndex;
use T3Docs\Typo3DocsTheme\Sitemap\ManualAddress;
use T3Docs\Typo3DocsTheme\TextRoles\ApiClassTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\ComposerTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\CssTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\FileTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\FluidTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\HtmlTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\InputTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\IssueReferenceTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\JavaScriptTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\OutputTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\PhpTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\PrivateIssueTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\RestructuredTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\ScssTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\ShellTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\SqlTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\T3extTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\T3srcTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\TSconfigTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\TypeScriptTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\TypoScriptTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\ViewhelperArgumentTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\ViewhelperTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\XmlTextTextRole;
use T3Docs\Typo3DocsTheme\TextRoles\YamlTextTextRole;
use T3Docs\Typo3DocsTheme\Twig\TwigExtension;
use T3Docs\VersionHandling\Packagist\PackagistService;
use phpDocumentor\Guides\Event\ModifyDocumentEntryAdditionalData;
use phpDocumentor\Guides\Event\PostCollectFilesForParsingEvent;
use phpDocumentor\Guides\Event\PostParseDocument;
use phpDocumentor\Guides\Event\PostProjectNodeCreated;
use phpDocumentor\Guides\Event\PostRenderProcess;
use phpDocumentor\Guides\Event\PreParseDocument;
use phpDocumentor\Guides\Event\PreParseProcess;
use phpDocumentor\Guides\Graphs\Renderer\PlantumlServerRenderer;
use phpDocumentor\Guides\ReferenceResolvers\DelegatingReferenceResolver;
use phpDocumentor\Guides\ReferenceResolvers\Interlink\InventoryRepository;
use phpDocumentor\Guides\RestructuredText\Directives\BaseDirective;
use phpDocumentor\Guides\RestructuredText\Directives\CodeBlockDirective as GuidesCodeBlockDirective;
use phpDocumentor\Guides\RestructuredText\Directives\SubDirective;
use phpDocumentor\Guides\RestructuredText\Parser\Interlink\InterlinkParser;
use phpDocumentor\Guides\RestructuredText\Parser\Productions\DirectiveContentRule;
use phpDocumentor\Guides\RestructuredText\Parser\Productions\DocumentRule;

use function Symfony\Component\DependencyInjection\Loader\Configurator\inline_service;
use function Symfony\Component\DependencyInjection\Loader\Configurator\param;
use function Symfony\Component\DependencyInjection\Loader\Configurator\service;
use function Symfony\Component\DependencyInjection\Loader\Configurator\tagged_iterator;

return static function (ContainerConfigurator $container): void {
    $container->services()
        ->defaults()
        ->autowire()
        ->autoconfigure()
        ->instanceof(SubDirective::class)
        ->bind('$startingRule', service(DirectiveContentRule::class))
        ->instanceof(BaseDirective::class)
        ->tag('phpdoc.guides.directive')
        ->set(AttachFileObjectsToFileTextRoleTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CheckEntryFileNameNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->public()
        ->set(CheckInterlinkShortcodeNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->public()
        ->set(CodeInHeadlineNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(RemovePrivateIssueParagraphsTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(TableCellDirectivesTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CheckConfvalFieldsNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(ConfvalFields::class)
        ->set(RedirectsNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(ReplacePermalinksNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CollectPrefixLinkTargetsTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CollectFileObjectsTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(ConfvalMenuNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(SortMenuEntriesByToctreeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(RemoveInterlinkSelfReferencesFromCrossReferenceNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(Typo3TalkNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CheckLinkTextNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CheckHeadlineAnchorsNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(CheckDuplicateAnchorsNodeTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(LintDiscouragedPhrasesTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(SentenceCaseHeadingLintTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(MissingAnchorHeadingLintTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(TwigExtension::class)
        ->tag('twig.extension')
        ->autowire()

        ->set(Permalinks::class)
        ->set(PageFiles::class)
        ->set(ChangelogEntry::class)
        ->set(ChangelogJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'changelogjson',
            ],
        )

        ->set(ClassIndex::class)

        ->set(UseStatements::class)

        ->set(ClassIndexJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'classindex',
            ],
        )

        ->set(FilesJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'filesjson',
            ],
        )

        ->set(ConfvalIndex::class)
        ->set(SearchFacets::class)
        ->set(ChangelogReferences::class)
        ->set(ConfvalVersions::class)

        ->set(ConfvalIndexJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'confvalindex',
            ],
        )

        ->set(CardImagePreNodeRenderer::class)
        ->tag('phpdoc.guides.prerenderer')

        ->set(ViewHelperIndex::class)
        ->set(ExternalViewHelpers::class)
        ->arg('$inventoryRepository', service(InventoryRepository::class))
        ->public()
        ->set(LocalViewHelpers::class)
        ->set(CollectViewHelpersTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(DescribeFluidViewHelpersTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')

        ->set(ExternalTypoScript::class)
        ->arg('$inventoryRepository', service(InventoryRepository::class))
        ->public()
        ->set(LocalTypoScript::class)
        ->set(CollectTypoScriptOptionsTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')
        ->set(DescribeTypoScriptTransformer::class)
        ->tag('phpdoc.guides.compiler.nodeTransformers')

        ->set(ViewHelpersJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'viewhelpersjson',
            ],
        )

        ->set(ManualAddress::class)
        ->arg('$inventoryRepository', service(InventoryRepository::class))

        ->set(SitemapXmlRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'sitemapxml',
            ],
        )

        ->set(LlmsTxtRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'llmstxt',
            ],
        )

        ->set(TocJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.html',
                'format' => 'tocjson',
            ],
        )

        ->set(MainMenuJsonRenderer::class)
        ->tag(
            'phpdoc.renderer.typerenderer',
            [
                'noderender_tag' => 'phpdoc.guides.noderenderer.mainmenujson',
                'format' => 'mainmenujson',
            ],
        )
        ->set(ManualsIndex::class)
        ->set(MainMenuJsonDocumentRenderer::class)
        ->tag('phpdoc.guides.noderenderer.mainmenu')
        ->set(IssueReferenceTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(PrivateIssueTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(phpDocumentor\Guides\ReferenceResolvers\Interlink\DefaultInventoryLoader::class)
        ->set(DefaultInterlinkParser::class)
        ->set(DefaultInventoryUrlBuilder::class)
        ->alias(InterlinkParserInterface::class, DefaultInterlinkParser::class)
        ->alias(InventoryUrlBuilderInterface::class, DefaultInventoryUrlBuilder::class)
        ->set(InventoryRepository::class, Typo3InventoryRepository::class)
        ->arg('$inventoryConfigs', param('phpdoc.guides.inventories'))
        ->set(InterlinkParser::class, ExtendedInterlinkParser::class)
        ->set(\phpDocumentor\Guides\RestructuredText\TextRoles\ApiClassTextRole::class, ApiClassTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(ComposerTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(CssTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(FileTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(FluidTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(HtmlTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(InputTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(JavaScriptTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(OutputTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(PhpTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(RestructuredTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(ScssTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(ShellTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(SqlTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(T3extTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(T3srcTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(TSconfigTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(TypeScriptTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(TypoScriptTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(ViewhelperTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role', ['domain' => 'typo3'])
        ->set(ViewhelperArgumentTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role', ['domain' => 'typo3'])
        ->set(XmlTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')
        ->set(YamlTextTextRole::class)
        ->tag('phpdoc.guides.parser.rst.text_role')

        ->set(TemplateFieldListItemRule::class)
        ->tag('phpdoc.guides.parser.rst.fieldlist')
        ->set(EditOnGitHubFieldListItemRule::class)
        ->tag('phpdoc.guides.parser.rst.fieldlist')
        ->set(CheckLinkTextFieldListItemRule::class)
        ->tag('phpdoc.guides.parser.rst.fieldlist')
        ->set(CheckHeadlineAnchorsFieldListItemRule::class)
        ->tag('phpdoc.guides.parser.rst.fieldlist')

        ->set(DelegatingReferenceResolver::class)
        ->arg('$resolvers', tagged_iterator('phpdoc.guides.reference_resolver', defaultPriorityMethod: 'getPriority'))

        ->set(DecoratingPlantumlRenderer::class)
        ->decorate(PlantumlServerRenderer::class)
        ->public()

        ->set(ConfvalMenuDirective::class)
        ->set(DirectoryTreeDirective::class)
        ->set(FigureDirective::class)
        ->arg('$startingRule', service(DirectiveContentRule::class))
        ->set(ImageDirective::class)
        ->set(GlossaryDirective::class)
        ->set(GroupTabDirective::class)
        ->set(IncludeDirective::class)
        ->set(LiteralincludeDirective::class)
        ->set(CodeBlockDirective::class)
        ->arg('$inner', service(GuidesCodeBlockDirective::class))
        ->set(VisibleLinesOption::class)
        ->set(FoldedLines::class)
        ->set(HtmlLineFolder::class)
        ->set(CodeFoldingExtension::class)
        ->tag('twig.extension')
        ->set(PhpCodeExtension::class)
        ->tag('twig.extension')
        ->set(MainMenuJsonDirective::class)
        ->set(RawDirective::class)
        ->set(SiteSetSettingsDirective::class)
        ->set(Typo3ApiClassDirective::class)
        ->arg('$startingRule', service(DocumentRule::class))
        ->set(Typo3FileDirective::class)
        ->set(T3FieldListTableDirective::class)
        ->set(IndexEntriesDirective::class)
        ->set(Typo3TalkDirective::class)
        // Intentionally override phpDocumentor's versionadded/versionchanged/deprecated
        // directives by name (these have the same getName()); the theme directive wins
        // because it is registered last in the "phpdoc.guides.directive" iterator.
        ->set(Typo3VersionAddedDirective::class)
        ->set(Typo3VersionChangedDirective::class)
        ->set(Typo3DeprecatedDirective::class)
        ->set(ViewHelperDirective::class)
        ->arg('$startingRule', service(DocumentRule::class))
        ->set(YoutubeDirective::class)
        ->set(CodeHighlight::class)
        ->arg('$languageAliases', [
            'none' => 'plaintext',
            'text' => 'plaintext',
        ])
        ->arg('$additionalLanguages', [
            ['typoscript', __DIR__ . '/../languages/typoscript.json'],
            ['rst', __DIR__ . '/../languages/rst.json'],
        ])
        ->arg('$classes', 'code-block')
        ->tag('twig.extension')
        ->autowire()

        // The inventories of other manuals are loaded with this client. A
        // failed request is tried once more after a second: a manual's
        // inventory is briefly missing while that manual is deployed, and a
        // render that fails on warnings would fail for it. The integration
        // tests remove it, so that a recorded 404 answers at once.
        // @see \T3Docs\Typo3DocsTheme\Integration\Http\RecordedHttpExtension
        ->set('t3docs.retrying_http_client', RetryableHttpClient::class)
        ->decorate(HttpClientInterface::class)
        ->args([
            service('.inner'),
            inline_service(GenericRetryStrategy::class)
                ->args([[...GenericRetryStrategy::DEFAULT_RETRY_STATUS_CODES, 404], 1000, 1.0]),
            1,
        ])

        ->set(PackagistService::class)
        ->set(Typo3VersionService::class)
        ->set(Typo3ApiService::class)
        ->set(TerService::class)
        ->set(ExtensionLinks::class)

        ->set(ObjectInventory::class)

        ->set(ExternalFileObjects::class)
        ->arg('$inventoryRepository', service(InventoryRepository::class))
        ->public()

        ->set(FileReferenceResolver::class)
        ->tag('phpdoc.guides.reference_resolver')

        // Register Event Listeners
        // Before AddThemeSettingsToProjectNode, which copies the shortcode
        // into the project node: the listeners run in this order.
        ->set(InterlinkShortcodeFromComposer::class)
        ->tag('event_listener', ['event' => PostProjectNodeCreated::class])

        ->set(AddThemeSettingsToProjectNode::class)
        ->tag('event_listener', ['event' => PostProjectNodeCreated::class])

        ->set(DeploymentMode::class)

        ->set(CopyResources::class)
        ->tag('event_listener', ['event' => PostRenderProcess::class])

        ->set(IgnoreLocalizationsFolders::class)
        ->tag('event_listener', ['event' => PostCollectFilesForParsingEvent::class])

        ->set(TestingModeActivator::class)
        ->tag('event_listener', ['event' => PreParseProcess::class])

        ->set(OriginalFileNameSetter::class)
        ->tag('event_listener', ['event' => PostParseDocument::class])

        ->set(NavigationTitleAnchorSetter::class)
        ->tag('event_listener', ['event' => ModifyDocumentEntryAdditionalData::class])

        // Source-level lint rules (#1157) and the listener that runs them.
        // (Pure source-hygiene checks — tabs, trailing whitespace, line length —
        // are intentionally NOT done here; they belong to .editorconfig /
        // editorconfig-checker. Only RST-semantic source checks live here.)
        ->set(SkippedHeadingLevelSourceRule::class)
        ->tag('typo3docs.lint.source_rule')
        ->set(SourceLintListener::class)
        ->arg('$rules', tagged_iterator('typo3docs.lint.source_rule'))
        ->tag('event_listener', ['event' => PreParseDocument::class]);
};
