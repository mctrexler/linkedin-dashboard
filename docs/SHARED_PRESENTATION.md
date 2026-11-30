# Shared Knowledgebase presentation

Updated November 30, 2026. styles/knowledgebase.css is deliberately identical across climate-podcasts, linkedin-dashboard, and climate-books. Import it after globals.css in pages/_app.jsx. Keep changes synchronized in all three repositories.

Centered 1280px outer page including 24px padding (16px on mobile); system UI font, 16px body; shared header, About dropdown, signup panel, 44px controls, green summary buttons, 760px reading dialogs, and three/two/one card columns at desktop/tablet/mobile widths. Semantic classes opt existing elements into these rules without changing data or interaction behavior. Body font also applies to dialogs rendered outside the page root. No external font download required.

This change concerns presentation only. Sheet editorial decisions and processing records are unchanged. Browser visual and interaction QA remains manual; automated tests and compilation do not establish visual fidelity.