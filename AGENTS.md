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
- The MVP records public declarations through the official Solana Memo program using a browser-only transaction module; this needs no custom deployment and must never be represented as a distribution contract or aid validation.
- Validate Phantom's signed transaction semantically against the exact Memo, payer and blockhash, allowing only bounded, recognized Compute Budget settings; wallet priority-fee additions must not bypass signature verification or the disclosed total fee ceiling.
- Memo preparation, pending signatures and confirmed receipts live in a shared React provider, separate from demo certificates; this prevents navigation or closing a modal from losing an in-flight transaction and never persists wallet credentials.
