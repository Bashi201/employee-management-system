# Login screen redesign

**Intent:** a split-screen `/login` that suits an employee management system.

## Approaches
1. **Split screen, Tailwind 4 + shadcn isolated to login (chosen)** - light form beside an office photo, in the app's navy.
2. Full-screen aurora shader with a centred card - built first, then replaced by the split screen.
3. Move the whole app to shadcn - consistent, but far beyond a login screen.

## Design
- Left: logo, sign-in / registration form, Remember Me, Forgotten Password. Right: self-hosted photo, navy overlay, three app features. The photo is hidden on phones.
- `components/ui/login.tsx` owns layout and validation (react-hook-form + zod); `LoginPage.jsx` owns Firebase calls and redirects.
- Password minimum stays at 6 for registration; sign-in has no length rule, so existing accounts are not locked out.
- Remember Me maps to Firebase local/session persistence. It is ticked by default, matching earlier behaviour.
- Password reset gives the same notice for known and unknown addresses.
- Tailwind lives in `src/tailwind.css` with no Preflight; the reset and tokens are scoped to `.shadcn-scope`. `src/index.css` is not changed.
