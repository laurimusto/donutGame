<?php
/**
 * Counts how many new players reach each of the first steps of Donut Downhill.
 * It keeps totals for each day in counts.json next to it, and nothing about anybody.
 * Needs PHP 7.4 and a folder that PHP may write to. Open the address in a browser to see the totals.
 */
declare(strict_types=1);

final class StepBook
{
    public const STEPS = ['loaded' => 'Game loaded', 'school' => 'Tutorial done', 'run-1' => 'First real run', 'run-3' => 'Third run'];
    private const MOST_DAYS = 400;

    private string $file;

    public function __construct(string $file)
    {
        $this->file = $file;
    }

    public function add(string $step, string $day): void
    {
        $handle = fopen($this->file, 'c+');
        if ($handle === false || !flock($handle, LOCK_EX)) {
            http_response_code(500);
            return;
        }
        $days = self::read((string) stream_get_contents($handle));
        $days[$day][$step] = ($days[$day][$step] ?? 0) + 1;
        ksort($days);
        rewind($handle);
        ftruncate($handle, 0);
        fwrite($handle, json_encode(array_slice($days, -self::MOST_DAYS, null, true)));
        fclose($handle);
    }

    /** @return array<string, array<string, int>> */
    public function days(): array
    {
        return is_file($this->file) ? self::read((string) file_get_contents($this->file)) : [];
    }

    private static function read(string $text): array
    {
        $days = json_decode($text, true);
        return is_array($days) ? $days : [];
    }
}

$book = new StepBook(__DIR__ . '/counts.json');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Access-Control-Allow-Origin: *');
    $step = (string) file_get_contents('php://input', false, null, 0, 20);
    if (isset(StepBook::STEPS[$step])) {
        $book->add($step, gmdate('Y-m-d'));
        http_response_code(204);
    } else {
        http_response_code(400);
    }
    exit;
}

$days = $book->days();
$totals = [];
foreach (StepBook::STEPS as $step => $name) {
    $totals[$step] = array_sum(array_column($days, $step));
}
$all = max(1, $totals['loaded']);
?>
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>Donut Downhill: where players stop</title>
<style>body { font: 17px/1.5 system-ui; margin: 24px; } td, th { padding: 6px 18px 6px 0; text-align: right; } td:first-child, th:first-child { text-align: left; }</style>
<h1>Where players stop</h1>
<table>
<tr><th>Step<th>Players<th>Share
<?php foreach (StepBook::STEPS as $step => $name): ?>
<tr><td><?= $name ?><td><?= $totals[$step] ?><td><?= round($totals[$step] / $all * 100) ?> %
<?php endforeach ?>
</table>
<h2>By day</h2>
<table>
<tr><th>Day<?php foreach (StepBook::STEPS as $name): ?><th><?= $name ?><?php endforeach ?>

<?php foreach (array_reverse($days, true) as $day => $counts): ?>
<tr><td><?= htmlspecialchars((string) $day) ?><?php foreach (StepBook::STEPS as $step => $name): ?><td><?= (int) ($counts[$step] ?? 0) ?><?php endforeach ?>

<?php endforeach ?>
</table>
</html>
