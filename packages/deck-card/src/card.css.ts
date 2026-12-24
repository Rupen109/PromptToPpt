/** The chat's own colours and font where it gives them (its CSS variables), ours otherwise. Buttons are 44 px: the card is used with a thumb too. */
export const CSS = `
:root{color-scheme:light;--ink:var(--color-text-primary,#0f172a);--soft:var(--color-text-secondary,#475569);--line:var(--color-border-primary,#d5dbe5);--ground:var(--color-background-primary,#fff);--hover:var(--color-background-secondary,#f1f5f9);--focus:#0b3dd0}
:root[data-theme=dark]{color-scheme:dark;--ink:var(--color-text-primary,#f8fafc);--soft:var(--color-text-secondary,#cbd5e1);--line:var(--color-border-primary,#475569);--ground:var(--color-background-primary,#1e1e1c);--hover:var(--color-background-secondary,#334155);--focus:#ffdf00}
*{box-sizing:border-box}
html,body{margin:0;background:transparent;color:var(--ink);font:14px/1.4 var(--font-sans,system-ui,-apple-system,"Segoe UI",sans-serif)}
.card{width:100%;display:flex;flex-direction:column;align-items:center}
.card.full{min-height:100vh;justify-content:center;background:var(--ground)}
.stage{overflow:hidden;border-radius:8px;border:1px solid var(--line);touch-action:pan-y;max-width:100%}
.stage:focus-visible,button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.wait{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--soft)}
.spin{width:18px;height:18px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--focus);animation:turn .8s linear infinite}
@keyframes turn{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.spin{animation:none}}
.bar{width:100%;min-height:56px;display:flex;align-items:center;gap:4px;padding-top:6px}
button{min-width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}
button:hover:not(:disabled){background:var(--hover)}
button:disabled{opacity:.35;cursor:default}
.count{min-width:52px;text-align:center;font-variant-numeric:tabular-nums;color:var(--soft)}
.title{flex:1;min-width:0;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.open{padding:0 14px;border:1px solid var(--line);font-weight:600;white-space:nowrap}
.line{margin:0;padding:12px 4px;width:100%}
.line button{text-decoration:underline;padding:0 6px}
.small{font-size:13px;color:var(--soft)}
.url{overflow-wrap:anywhere;user-select:all}
@media (max-width:480px){.where{display:none}}
`
