<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep Phantom state in a shared React provider using only the official injected Solana provider; this synchronizes all existing pages without storing wallet credentials.
- Read balances directly from a genesis-verified Devnet RPC in browser effects; no server infrastructure or extra SDK is needed for connection-only functionality.
- Distribution recording remains blocked until a deployed program and instruction/account configuration exist; never substitute transfer or memo transactions for a distribution program.
