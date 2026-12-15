"""Guards that keep dev scripts off the live Supabase project. Run: npm run test:scripts"""
import contextlib
import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
from supabase_target import resolve_project  # noqa: E402

LIVE = 'kyoabyflvstsvvenmcot'
DEV = 'abcdefghijklmnopqrst'


def run(env, allow=False):
    with contextlib.redirect_stdout(io.StringIO()):
        return resolve_project(allow, env)


class ResolveProject(unittest.TestCase):
    def test_no_default_project(self):
        with self.assertRaisesRegex(SystemExit, 'No Supabase project selected'):
            run({})

    def test_live_refused_without_flag(self):
        for env in ({'SUPABASE_PROJECT_REF': LIVE}, {'EXPO_PUBLIC_SUPABASE_URL': f'https://{LIVE}.supabase.co'}):
            with self.assertRaisesRegex(SystemExit, 'Refusing to run against the LIVE project'):
                run(env)

    def test_live_allowed_with_flag(self):
        self.assertEqual(run({'SUPABASE_PROJECT_REF': LIVE}, allow=True), LIVE)

    def test_dev_from_ref_or_url(self):
        self.assertEqual(run({'SUPABASE_PROJECT_REF': DEV}), DEV)
        self.assertEqual(run({'EXPO_PUBLIC_SUPABASE_URL': f'https://{DEV}.supabase.co/'}), DEV)

    def test_mismatch_refused(self):
        # A dev ref with a live URL would run SQL on dev but smoke-test live; refuse.
        with self.assertRaisesRegex(SystemExit, 'does not match'):
            run({'SUPABASE_PROJECT_REF': DEV, 'EXPO_PUBLIC_SUPABASE_URL': f'https://{LIVE}.supabase.co'})

    def test_bad_values_refused(self):
        with self.assertRaises(SystemExit):
            run({'SUPABASE_PROJECT_REF': 'not-a-ref'})
        with self.assertRaises(SystemExit):
            run({'EXPO_PUBLIC_SUPABASE_URL': f'http://{DEV}.supabase.co'})


if __name__ == '__main__':
    unittest.main()
