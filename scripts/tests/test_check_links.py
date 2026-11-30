import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_links import check, slug


class LinkCheckTests(unittest.TestCase):
    def test_github_style_slugs(self):
        self.assertEqual(
            slug(" Architecture & Technical Specifications"),
            "architecture--technical-specifications",
        )
        self.assertEqual(slug("1. First `start`"), "1-first-start")

    def test_reports_missing_files_and_headings_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "docs").mkdir()
            (root / "docs" / "guide.md").write_text("# Guide\n## Set up\n")
            (root / "README.md").write_text(
                "[ok](docs/guide.md) [ok](docs/guide.md#set-up) [ok](#top)\n"
                "# Top\n"
                "[gone](docs/missing.md) [bad](docs/guide.md#nope)\n"
                "[web](https://example.com) [gh](../../releases)\n"
                "```\n[ignored](nowhere.md)\n```\n"
            )
            problems = check(root)
        self.assertEqual(len(problems), 2, problems)
        self.assertTrue(problems[0].startswith("missing file"))
        self.assertTrue(problems[1].startswith("missing heading"))


if __name__ == "__main__":
    unittest.main()
