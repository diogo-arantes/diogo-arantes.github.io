"""ICONES — desenha os ícones do aplicativo em icones/. Garante: o de 512 "cheio" tem folga para o recorte do Android. Uso: python3 ferramentas/icones.py (pede playwright)."""
from playwright.sync_api import sync_playwright


def arte(cheio):
    raio, k = (0, .78) if cheio else (112, 1)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1240"/><stop offset=".52" stop-color="#c23a5e"/><stop offset=".62" stop-color="#ff8a3e"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ff5a6e"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1836"/><stop offset="1" stop-color="#160812"/></linearGradient><clipPath id="r"><rect width="512" height="512" rx="{raio}"/></clipPath><clipPath id="o"><circle cx="256" cy="226" r="132"/></clipPath></defs>
<g clip-path="url(#r)"><rect width="512" height="512" fill="url(#c)"/><g transform="translate(256 256) scale({k}) translate(-256 -256)"><circle cx="256" cy="226" r="132" fill="url(#s)"/><g fill="#a83058" clip-path="url(#o)"><rect x="110" y="236" width="292" height="7"/><rect x="110" y="260" width="292" height="11"/><rect x="110" y="288" width="292" height="16"/></g></g>
<path d="M-60 330h632v240H-60z" fill="#2a0f28"/><path d="M236 330h40l250 240H-14z" fill="url(#p)"/><path d="M238 458h36l9 60h-54z" fill="#2ff0dd"/><path d="M236 330L-14 570M276 330l250 240" stroke="#ff4a8a" stroke-width="9"/>
<g transform="translate(256 356) scale({k * .98}) translate(-256 -356)"><path d="M150 392c4-26 14-34 34-38l26-40c5-8 12-11 22-11h48c10 0 17 3 22 11l26 40c20 4 30 12 34 38v34c0 8-4 12-12 12H162c-8 0-12-4-12-12z" fill="#ff4a2e"/><path d="M200 352l17-27c3-5 7-7 14-7h50c7 0 11 2 14 7l17 27z" fill="#1a1020"/><rect x="158" y="378" width="58" height="19" rx="6" fill="#ffd24a"/><rect x="296" y="378" width="58" height="19" rx="6" fill="#ffd24a"/><rect x="224" y="396" width="64" height="24" rx="4" fill="#fff1dc"/><rect x="160" y="432" width="42" height="26" rx="7" fill="#120810"/><rect x="310" y="432" width="42" height="26" rx="7" fill="#120810"/><path d="M146 344h220v12H146z" fill="#c22f1c"/></g></g></svg>'''


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    for nome, lado, cheio in (('192', 192, 0), ('512', 512, 0), ('180', 180, 1), ('512-cheio', 512, 1)):
        pg.set_viewport_size({'width': lado, 'height': lado})
        pg.set_content(f'<style>body{{margin:0}}svg{{width:{lado}px;height:{lado}px;display:block}}</style>' + arte(cheio))
        pg.screenshot(path=f'icones/{nome}.png', omit_background=True)
    b.close()
