"""Resolve which Supabase project a database/smoke script may touch.

There is no default project. The target comes from SUPABASE_PROJECT_REF or, if
that is unset, from the host of EXPO_PUBLIC_SUPABASE_URL. When both are set they
must agree. Production projects are refused unless the caller passes
--allow-production on the command line.

SUPABASE_ACCESS_TOKEN is a personal access token that can reach every project in
the account, so this check is the only thing stopping a dev run from hitting
production. Keep it in every script that uses the token.
"""
import os
import re
from urllib.parse import urlparse

# Projects that serve real users. Add any future production project here.
PRODUCTION_PROJECT_REFS = frozenset({'kyoabyflvstsvvenmcot'})
ALLOW_PRODUCTION_FLAG = '--allow-production'
_REF = re.compile(r'^[a-z0-9]{20}$')


def _ref_from_url(url):
    parsed = urlparse(url.strip())
    host = parsed.hostname or ''
    if parsed.scheme != 'https' or not host.endswith('.supabase.co'):
        raise SystemExit('EXPO_PUBLIC_SUPABASE_URL must look like https://<project-ref>.supabase.co')
    return host[: -len('.supabase.co')]


def resolve_project(allow_production=False, environ=None):
    """Return the project ref to use, or exit with a clear reason."""
    env = os.environ if environ is None else environ
    explicit = (env.get('SUPABASE_PROJECT_REF') or '').strip()
    url = (env.get('EXPO_PUBLIC_SUPABASE_URL') or '').strip()
    from_url = _ref_from_url(url) if url else ''
    if explicit and from_url and explicit != from_url:
        raise SystemExit(
            f'SUPABASE_PROJECT_REF ({explicit}) does not match EXPO_PUBLIC_SUPABASE_URL ({from_url}). '
            'Point both at the same project. Nothing was run.')
    ref = explicit or from_url
    if not ref:
        raise SystemExit(
            'No Supabase project selected. Set SUPABASE_PROJECT_REF (and EXPO_PUBLIC_SUPABASE_URL) '
            'to your DEV project. See docs/dev-database.md. Nothing was run.')
    if not _REF.match(ref):
        raise SystemExit(f'"{ref}" is not a valid Supabase project ref. Nothing was run.')
    if ref in PRODUCTION_PROJECT_REFS:
        if not allow_production:
            raise SystemExit(
                f'Refusing to run against the LIVE project {ref}. Point SUPABASE_PROJECT_REF at the dev '
                f'project, or pass {ALLOW_PRODUCTION_FLAG} if you really mean production. Nothing was run.')
        print(f'WARNING: running against LIVE production project {ref} ({ALLOW_PRODUCTION_FLAG} given).')
    else:
        print(f'Target Supabase project: {ref} (non-production).')
    return ref
