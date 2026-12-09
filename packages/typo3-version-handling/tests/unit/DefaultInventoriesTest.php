<?php

declare(strict_types=1);

namespace T3Docs\VersionHandling\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use T3Docs\VersionHandling\DefaultInventories;

#[CoversClass(DefaultInventories::class)]
final class DefaultInventoriesTest extends TestCase
{
    /** @return iterable<string, array{DefaultInventories, string, string}> */
    public static function retiredManualsProvider(): iterable
    {
        foreach ([DefaultInventories::t3tsconfig, DefaultInventories::t3ts45] as $inventory) {
            foreach (['main', '14.3', '13.4', '12.4'] as $version) {
                yield $inventory->value . ' ' . $version => [
                    $inventory,
                    $version,
                    'https://docs.typo3.org/m/typo3/reference-typoscript/' . $version . '/en-us/',
                ];
            }
        }
        yield 't3tsconfig 11.5' => [
            DefaultInventories::t3tsconfig,
            '11.5',
            'https://docs.typo3.org/m/typo3/reference-tsconfig/11.5/en-us/',
        ];
        yield 't3ts45 11.5' => [
            DefaultInventories::t3ts45,
            '11.5',
            'https://docs.typo3.org/m/typo3/tutorial-typoscript-in-45-minutes/11.5/en-us/',
        ];
    }

    #[Test]
    #[DataProvider('retiredManualsProvider')]
    public function retiredManualsLinkToTheTypoScriptReferenceFrom124On(DefaultInventories $inventory, string $version, string $expected): void
    {
        self::assertSame($expected, $inventory->getUrl($version));
    }
}
