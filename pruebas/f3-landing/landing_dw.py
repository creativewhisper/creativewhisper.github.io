#!/usr/bin/env python3
# F3 · 11-dic-2026 · Genera las dos páginas públicas de Digital Whisper (susurro-digital/ en español y digital-whisper/ en inglés)
# desde un solo molde, para que no se separen. Los textos están aquí, en T; el estilo en assets/dw-avance.css y el movimiento en
# assets/dw-avance.js. La página es un avance: dice qué consigue el cliente y cómo se entra, no cómo funciona el servicio.
# Uso (desde la raíz del repo):  python3 pruebas/f3-landing/landing_dw.py
import json, sys, re, os
REPO = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
V = '2'   # versión de dw-avance.css y dw-avance.js

T = {
 'es': dict(
  lang='es', dir='susurro-digital', url='https://creativewhisper.net/susurro-digital/', otra='/digital-whisper/', otra_l='en', locale='es_EC',
  redir='', redir_c='',   # la versión en español no redirige a nadie (así está hoy)
  title='Digital Whisper — Tu negocio responde, publica y escucha',
  desc='Digital Whisper es un servicio de Creative Whisper. Tu negocio responde, publica y escucha. Trabajamos por referencia y con clientes exclusivos. Si no te refirieron, pide una demo.',
  skip='Saltar al contenido', marca_aria='Digital Whisper, de Creative Whisper. Ir a Creative Whisper', lang_sw='ES <b>/</b> EN', lang_aria='Read this page in English',
  entrar='Ingresar', cta='Pedir una demo', cta2='Cómo se entra', cue='Desliza',
  label='Digital Whisper · Por invitación',
  h1='Tu negocio <span class="nb"><b class="k" style="--c:var(--orange)">responde</b>,</span> <span class="nb"><b class="k" style="--c:var(--red);--t:#fff">publica</b></span> y <span class="nb"><b class="k" style="--c:var(--teal)">escucha</b>.</span>',
  sub='Un servicio de Creative Whisper. Trabajamos por referencia y con clientes exclusivos.',
  paneles=[('Responde', 'Tus clientes reciben respuesta a cualquier hora.'),
           ('Publica', 'Tu contenido de la semana llega listo. Nada sale sin tu aprobación.'),
           ('Escucha', 'Sabes qué piden tus clientes y qué les molesta.')],
  entrada_label='Cómo se entra',
  entrada='Trabajamos por <b data-c="orange" data-fg="ink">referencia</b> y con clientes <b data-c="red" data-fg="paper">exclusivos</b>. Si no te refirieron, pide una <b data-c="teal" data-fg="ink">demo</b>.',
  talk_label='Por invitación', talk_h2='Pide una<br>demo.',
  talk_p='Trabajamos por referencia. Si no te refirieron, pide una demo y la revisamos. Te escribimos por WhatsApp o por correo.',
  faq_aria='Preguntas frecuentes',
  faq=[('¿Cómo se entra?', 'Por recomendación. Si no te refirieron, pide una demo y la revisamos.'),
       ('¿Cómo funciona?', 'Te lo mostramos en la demo.'),
       ('¿Se publica algo sin mi aprobación?', 'No. Cada publicación espera tu aprobación.'),
       ('¿Cuánto cuesta?', 'Depende de tu negocio. Lo vemos en la demo.'),
       ('¿En qué idiomas atiende?', 'En español y en inglés.')],
  card_h='Tus datos', card_p='Revisamos cada pedido. Te respondemos por WhatsApp o por correo.',
  f_nombre='Tu nombre', f_negocio='Nombre de tu negocio', f_wa='Tu WhatsApp', f_wa_ph='0991234567', f_tipo='Tipo de negocio',
  tipos=[('restaurante', 'Restaurante o cafetería'), ('clinica', 'Clínica o consultorio'), ('tienda', 'Tienda o comercio'), ('servicios_profesionales', 'Servicios profesionales'), ('otro', 'Otro tipo de negocio')],
  f_correo='Tu correo', f_acepta='Acepto el <a href="../privacidad.html" target="_blank" rel="noopener">aviso de privacidad</a> de Creative Whisper.',
  f_enviar='Pedir una demo', f_nota='Solo usamos tus datos para responderte.',
  ya='¿Ya eres cliente?', ya_entrar='Ingresar a tu cuenta', instalar='Instalar Digital Whisper',
  pie_sub='Un servicio de <a href="../">Creative Whisper</a> · Quito, Ecuador · <a href="mailto:hola@creativewhisper.net">hola@creativewhisper.net</a>',
  pie_aria='Legal',
  pie=[('../privacidad.html', 'Privacidad'), ('../terminos.html', 'Términos'), ('../reembolsos.html', 'Reembolsos')],   # sin «Precios» (Matías, 11-dic 19:00)
  cookies='Configurar cookies', otra_txt='EN',
  ld_org_desc=None,
  ld_serv='Digital Whisper es un servicio de Creative Whisper para negocios: con él, el negocio responde a sus clientes, publica contenido y escucha lo que le dicen. Se trabaja por referencia y con clientes exclusivos; se entra por recomendación o pidiendo una demo, que el equipo revisa.',
  ld_tipo='Atención al cliente y contenido para negocios',
  TXT={"e_nombre": "Escribe tu nombre.", "e_negocio": "Escribe el nombre de tu negocio.", "e_wa": "Escribe tu WhatsApp (ejemplo: 0991234567).", "e_correo": "Escribe un correo válido.", "e_acepta": "Para enviar tu pedido hay que aceptar el aviso de privacidad.", "e_red": "No se pudo enviar. Inténtalo otra vez en un momento.", "f_enviando": "Enviando…", "f_listo": "Recibido. El equipo revisa tu pedido de demo y te escribe por WhatsApp o por correo.", "f_listo2": "¿Ya eres cliente? ", "f_listo_l": "Ingresa aquí", "ag_boton": "¿Dudas? Pregúntame", "ag_saludo": "Hola. Soy el asistente de Digital Whisper. Te cuento qué consigue tu negocio y cómo pedir una demo.", "ag_sug": ["¿Qué consigue mi negocio?", "¿Cómo se entra?", "¿Cómo pido una demo?"]},
 ),
 'en': dict(
  lang='en', dir='digital-whisper', url='https://creativewhisper.net/digital-whisper/', otra='/susurro-digital/', otra_l='es', locale='en_US',
  redir='(function(){try{var s=localStorage.getItem("cw-lang");if(s==="en")return;var l=(navigator.languages&&navigator.languages[0])||navigator.language||"";if(s==="es"||/^es\\b/i.test(l))location.replace("/susurro-digital/"+location.search+location.hash);}catch(e){}})();',
  redir_c='idioma: inglés por defecto; navegador en español -> versión en español (salvo elección manual)',
  title='Digital Whisper — Your business answers, posts and listens',
  desc='Digital Whisper is a service by Creative Whisper. Your business answers, posts and listens. We work by referral, with exclusive clients. If nobody referred you, request a demo.',
  skip='Skip to content', marca_aria='Digital Whisper, by Creative Whisper. Go to Creative Whisper', lang_sw='EN <b>/</b> ES', lang_aria='Leer esta página en español',
  entrar='Log in', cta='Request a demo', cta2='How to get in', cue='Scroll',
  label='Digital Whisper · By invitation',
  h1='Your business <span class="nb"><b class="k" style="--c:var(--orange)">answers</b>,</span> <span class="nb"><b class="k" style="--c:var(--red);--t:#fff">posts</b></span> and <span class="nb"><b class="k" style="--c:var(--teal)">listens</b>.</span>',
  sub='A service by Creative Whisper. We work by referral, with exclusive clients.',
  paneles=[('Answers', 'Your customers get an answer at any hour.'),
           ('Posts', 'Your week’s content arrives ready. Nothing goes out without your approval.'),
           ('Listens', 'You know what your customers ask for and what bothers them.')],
  entrada_label='How to get in',
  entrada='We work by <b data-c="orange" data-fg="ink">referral</b>, with <b data-c="red" data-fg="paper">exclusive</b> clients. If nobody referred you, request a <b data-c="teal" data-fg="ink">demo</b>.',
  talk_label='By invitation', talk_h2='Request a<br>demo.',
  talk_p='We work by referral. If nobody referred you, request a demo and we will review it. We write to you on WhatsApp or by email.',
  faq_aria='Frequently asked questions',
  faq=[('How do I get in?', 'By recommendation. If nobody referred you, request a demo and we will review it.'),
       ('How does it work?', 'We show you in the demo.'),
       ('Is anything published without my approval?', 'No. Every post waits for your approval.'),
       ('How much does it cost?', 'It depends on your business. We go over it in the demo.'),
       ('Which languages does it work in?', 'Spanish and English.')],
  card_h='Your details', card_p='We review every request. We reply on WhatsApp or by email.',
  f_nombre='Your name', f_negocio='Your business name', f_wa='Your WhatsApp', f_wa_ph='+1 415 555 0123', f_tipo='Type of business',
  tipos=[('restaurante', 'Restaurant or café'), ('clinica', 'Clinic or practice'), ('tienda', 'Shop or retail'), ('servicios_profesionales', 'Professional services'), ('otro', 'Another type of business')],
  f_correo='Your email', f_acepta='I accept Creative Whisper’s <a href="../privacy.html" target="_blank" rel="noopener">privacy notice</a>.',
  f_enviar='Request a demo', f_nota='We only use your details to reply to you.',
  ya='Already a client?', ya_entrar='Log in to your account', instalar='Install Digital Whisper',
  pie_sub='A service by <a href="../">Creative Whisper</a> · Quito, Ecuador · <a href="mailto:hola@creativewhisper.net">hola@creativewhisper.net</a>',
  pie_aria='Legal',
  pie=[('../privacy.html', 'Privacy'), ('../terms.html', 'Terms'), ('../refunds.html', 'Refunds')],
  cookies='Cookie settings', otra_txt='ES',
  ld_serv='Digital Whisper is a service by Creative Whisper for businesses: with it, a business answers its customers, publishes content and listens to what they say. It works by referral, with exclusive clients; you get in by recommendation or by requesting a demo, which the team reviews.',
  ld_tipo='Customer care and content for businesses',
  TXT={"e_nombre": "Please enter your name.", "e_negocio": "Please enter your business name.", "e_wa": "Please enter your WhatsApp number with country code (for example +1 415 555 0123).", "e_correo": "Please enter a valid email.", "e_acepta": "Please accept the privacy notice to send your request.", "e_red": "We could not send it. Please try again in a moment.", "f_enviando": "Sending…", "f_listo": "Got it. The team will review your demo request and write to you on WhatsApp or by email.", "f_listo2": "Already a client? ", "f_listo_l": "Log in here", "ag_boton": "Questions? Ask me", "ag_saludo": "Hi. I am the Digital Whisper assistant. I can tell you what your business gets and how to request a demo.", "ag_sug": ["What does my business get?", "How do I get in?", "How do I request a demo?"]},
 ),
}

ORG = {"@type": ["ProfessionalService", "Organization"], "@id": "https://creativewhisper.net/#organization", "name": "Creative Whisper", "url": "https://creativewhisper.net/", "logo": "https://creativewhisper.net/assets/logo-cw.png", "image": "https://creativewhisper.net/assets/monograma-cw.png"}

SVG = ('<svg viewBox="132 132 760 760" aria-hidden="true" focusable="false">'
       '<g class="dw-sl"><path d="M512,512L394.57,150.6A380,380 0 0 1 819.43,288.64Z" fill="#F5A300"/></g>'
       '<g class="dw-sl"><path d="M512,512L819.43,288.64A380,380 0 0 1 819.43,735.36Z" fill="#E3120B"/></g>'
       '<g class="dw-sl"><path d="M512,512L819.43,735.36A380,380 0 0 1 394.57,873.4Z" fill="#FFD7BD"/></g>'
       '<g class="dw-sl"><path d="M512,512L394.57,873.4A380,380 0 0 1 132,512Z" fill="#3EA398"/></g>'
       '<g class="dw-sl"><path d="M512,512L132,512A380,380 0 0 1 394.57,150.6Z" fill="#0A0908"/></g></svg>')

def org_de(viejo):
    """El bloque de la organización se conserva tal como está publicado (es el mismo en todo el sitio)."""
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', viejo, re.S)
    g = json.loads(m.group(1))['@graph']
    return next(x for x in g if x.get('@id', '').endswith('#organization'))

def pagina(t, org):
    es = t['lang'] == 'es'
    faq_ld = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in t['faq']]
    ld = {"@context": "https://schema.org", "@graph": [
        org,
        {"@type": "Service", "@id": t['url'] + "#service", "name": "Digital Whisper", "serviceType": t['ld_tipo'], "description": t['ld_serv'], "url": t['url'],
         "provider": {"@id": "https://creativewhisper.net/#organization"}, "areaServed": {"@type": "Country", "name": "Ecuador"}, "inLanguage": t['lang']},
        {"@type": "WebPage", "@id": t['url'] + "#webpage", "url": t['url'], "name": t['title'], "description": t['desc'], "inLanguage": t['lang'],
         "isPartOf": {"@id": "https://creativewhisper.net/#website"}, "about": {"@id": "https://creativewhisper.net/#organization"}},
        {"@type": "FAQPage", "@id": t['url'] + "#faq", "inLanguage": t['lang'], "mainEntity": faq_ld}]}
    COL = [('orange', 'orange', 'ink'), ('red', 'red-e', 'paper'), ('teal', 'teal-e', 'ink')]
    paneles = ''
    for i, ((tit, txt), (c, e, fg)) in enumerate(zip(t['paneles'], COL)):
        paneles += f'''
    <div class="strp" style="--c:var(--{c});--e:var(--{e});--fg:var(--{fg})">
      <b class="edge"></b>
      <div class="fill"><div class="p-in" data-n="0{i+1}">
        <div class="p-copy">
          <span class="label">0{i+1} / 03</span>
          <h2 class="p-title display">{tit}</h2>
          <p class="p-text">{txt}</p>
        </div>
      </div></div>
    </div>'''
    faq = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in t['faq'])
    tipos = ''.join(f'<option value="{v}"{" selected" if v == "otro" else ""}>{n}</option>' for v, n in t['tipos'])
    pie = ''.join(f'<a href="{h}">{n}</a>' for h, n in t['pie'])
    txt_js = json.dumps(t['TXT'], ensure_ascii=False)
    redir = f"<script>/* {t['redir_c']} */{t['redir']}</script>" if t['redir'] else ''
    return f'''<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
{redir}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF">
<title>{t['title']}</title>
<link rel="icon" href="../assets/pwa/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="../assets/pwa/favicon-16.png" sizes="16x16" type="image/png">
<link rel="icon" href="../assets/pwa/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../assets/pwa/icono-180.png">
<link rel="manifest" href="../manifest-dw.webmanifest">
<meta name="description" content="{t['desc']}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Creative Whisper">
<meta property="og:title" content="{t['title']}">
<meta property="og:description" content="{t['desc']}">
<meta property="og:locale" content="{t['locale']}">
<meta property="og:url" content="{t['url']}">
<meta property="og:image" content="https://creativewhisper.net/assets/og-cw-logo.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{t['url']}">
<link rel="alternate" hreflang="es" href="https://creativewhisper.net/susurro-digital/">
<link rel="alternate" hreflang="en" href="https://creativewhisper.net/digital-whisper/">
<link rel="alternate" hreflang="x-default" href="https://creativewhisper.net/digital-whisper/">
<script>document.documentElement.classList.add('js')</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=Hanken+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="../assets/dw-avance.css?v={V}">
<script src="../assets/instalar.js?v=1"></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False, separators=(',', ':'))}</script>
</head>
<body>
<!-- Página pública de Digital Whisper (F3 · 11-dic-2026). Es un avance: dice qué consigue el cliente, no cómo se hace.
     Las dos versiones (susurro-digital/ y digital-whisper/) salen del mismo molde: pruebas/f3-landing/landing_dw.py. No editar a mano. -->
<a class="skip" href="#contenido">{t['skip']}</a>

<div class="intro" aria-hidden="true">
  <i style="--k:0;--c:var(--orange);--e:var(--orange)"></i><i style="--k:1;--c:var(--red);--e:var(--red-e)"></i><i style="--k:2;--c:var(--peach);--e:var(--peach-e)"></i><i style="--k:3;--c:var(--teal);--e:var(--teal-e)"></i><i style="--k:4;--c:var(--ink);--e:var(--beige)"></i>
</div>

<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="../" aria-label="{t['marca_aria']}">
      <img src="../assets/pwa/favicon.svg" alt="" width="38" height="38">
      <span>DIGITAL WHISPER<small>BY CREATIVE WHISPER</small></span>
    </a>
    <a class="pill-l" href="{t['otra']}" hreflang="{t['otra_l']}" lang="{t['otra_l']}" data-set-lang="{t['otra_l']}" aria-label="{t['lang_aria']}">{t['lang_sw']}</a>
    <a class="pill-l entrar" href="/cuenta/?lang={t['lang']}" data-entrar>{t['entrar']}</a>
    <a class="btn btn--ink" href="#demo">{t['cta']}</a>
  </div>
  <i class="progress" aria-hidden="true"></i>
</header>

<main id="contenido">

<!-- 1 · PORTADA Y LOS TRES RESULTADOS -->
<section class="hero" id="inicio">
  <div class="stage">
    <div class="hero-top">
      <div class="hero-copy wrap">
        <div class="in">
          <span class="label">{t['label']}</span>
          <h1 class="display">{t['h1']}</h1>
          <p class="sub">{t['sub']}</p>
          <div class="ctas">
            <a class="btn btn--ink mag" href="#demo">{t['cta']}</a>
            <a class="btn btn--ghost" href="#entrada">{t['cta2']}</a>
          </div>
        </div>
      </div>
      <div class="disc" aria-hidden="true">{SVG}</div>
      <span class="cue" aria-hidden="true"><i></i>{t['cue']}</span>
    </div>
{paneles}

    <div class="strp" id="entrada" style="--c:var(--paper);--e:var(--ink);--fg:var(--ink)">
      <b class="edge"></b>
      <div class="fill"><div class="p-in">
        <div class="p-copy">
          <span class="label">{t['entrada_label']}</span>
          <p class="st-text js-words">{t['entrada']}</p>
          <a class="btn btn--ink mag" href="#demo">{t['cta']}</a>
        </div>
      </div></div>
    </div>
  </div>
</section>

<!-- 2 · DE BLANCO A NEGRO -->
<div class="bars" aria-hidden="true"><div><i style="--c:var(--orange)"></i><i style="--c:var(--red)"></i><i style="--c:var(--peach)"></i><i style="--c:var(--teal)"></i><i style="--c:var(--beige)"></i><i style="--c:var(--orange)"></i><i style="--c:var(--red)"></i><i style="--c:var(--peach)"></i><i style="--c:var(--teal)"></i><i style="--c:var(--beige)"></i></div></div>

<!-- 3 · PEDIR UNA DEMO -->
<section class="talk" id="demo">
  <div class="wrap grid">
    <div>
      <span class="label">{t['talk_label']}</span>
      <h2 class="display">{t['talk_h2']}</h2>
      <p class="lede">{t['talk_p']}</p>
      <div class="faq" id="faq" aria-label="{t['faq_aria']}">{faq}</div>
    </div>
    <div class="card" id="solicitar">
      <h3>{t['card_h']}</h3>
      <p class="ayuda">{t['card_p']}</p>
      <form class="reg" id="solicitud" novalidate>
        <div class="fila">
          <label><span class="rot">{t['f_nombre']}</span><input type="text" id="rNombre" name="cw-persona" maxlength="80" autocomplete="name" required></label>
          <label><span class="rot">{t['f_negocio']}</span><input type="text" id="rNegocio" name="cw-negocio" maxlength="80" autocomplete="organization" required></label>
        </div>
        <div class="fila">
          <label><span class="rot">{t['f_wa']}</span><input type="tel" id="rWhatsapp" name="cw-whatsapp" maxlength="20" autocomplete="tel" placeholder="{t['f_wa_ph']}" required></label>
          <label><span class="rot">{t['f_tipo']}</span><select id="rVertical" name="cw-tipo">{tipos}</select></label>
        </div>
        <label><span class="rot">{t['f_correo']}</span><input type="email" id="rCorreo" name="cw-correo" maxlength="120" autocomplete="email" required></label>
        <div class="trampa" aria-hidden="true"><label>Sitio web<input type="text" id="rSitio" name="sitio" tabindex="-1" autocomplete="off"></label></div>
        <label class="acepta"><input type="checkbox" id="rAcepta"> <span>{t['f_acepta']}</span></label>
        <div class="aviso-reg mal" id="rError" role="alert" hidden></div>
        <button class="btn btn--orange" type="submit" id="rEnviar">{t['f_enviar']}</button>
        <p class="nota" id="rNota">{t['f_nota']}</p>
        <div class="aviso-reg ok" id="rListo" role="status" hidden></div>
      </form>
    </div>
  </div>
</section>

</main>

<footer>
  <div class="wrap">
    <div class="ya"><span>{t['ya']}</span><a class="pill-l entrar" href="/cuenta/?lang={t['lang']}">{t['ya_entrar']}</a><button type="button" class="pill-l" data-dw-instalar id="yaInstalar" hidden><img src="../assets/pwa/icono-192.png" alt="" width="20" height="20"><span>{t['instalar']}</span></button></div>
    <div class="marca"><b>Digital Whisper</b><span>{t['pie_sub']}</span></div>
    <nav aria-label="{t['pie_aria']}">{pie}<span data-cookies-wrap><a href="#" data-cookies>{t['cookies']}</a></span><a href="{t['otra']}" hreflang="{t['otra_l']}" lang="{t['otra_l']}" data-set-lang="{t['otra_l']}">{t['otra_txt']}</a></nav>
  </div>
</footer>

<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="../assets/dw-avance.js?v={V}" onerror="document.documentElement.classList.add('static')"></script>
<script src="../assets/lang.js" defer></script>
<script src="../assets/arrastrable.js?v=2"></script>
<script src="../assets/agente-escucha.js?v=119"></script>
<script>
"use strict";
// Página pública de Digital Whisper. Con el servidor solo hace una cosa: dejar el pedido de una demo. No crea cuentas:
// cada pedido lo acepta o lo rechaza el equipo en la Oficina. Aquí no hay planes, límites ni precios, ni se cuenta cómo funciona el servicio por dentro.
const API = "https://jlyrymgbykhpktabvlkl.supabase.co/functions/v1/cuenta-cliente";
const IDIOMA = "{t['lang']}";
const TXT = {txt_js};
const $ = (s) => document.querySelector(s);
async function api(cuerpo) {{
  const r = await fetch(API, {{ method: "POST", headers: {{ "content-type": "application/json" }}, body: JSON.stringify(cuerpo) }});
  const j = await r.json().catch(() => ({{}}));
  if (!r.ok) throw new Error(j.error || TXT.e_red);
  return j;
}}

$("#solicitud").addEventListener("submit", async (e) => {{
  e.preventDefault();
  const err = $("#rError"), b = $("#rEnviar"); err.hidden = true;
  const mostrar = (t, campo) => {{ err.textContent = t; err.hidden = false; if (campo) $(campo).focus(); }};
  if ($("#rNombre").value.trim().length < 2) return mostrar(TXT.e_nombre, "#rNombre");
  if ($("#rNegocio").value.trim().length < 2) return mostrar(TXT.e_negocio, "#rNegocio");
  if ($("#rWhatsapp").value.replace(/\\D/g, "").length < 8) return mostrar(TXT.e_wa, "#rWhatsapp");
  if (!/^[^@\\s]+@[^@\\s]+\\.[a-z]{{2,}}$/i.test($("#rCorreo").value.trim())) return mostrar(TXT.e_correo, "#rCorreo");
  if (!$("#rAcepta").checked) return mostrar(TXT.e_acepta);
  b.disabled = true; const antes = b.textContent; b.textContent = TXT.f_enviando;
  try {{
    // Se envía con el nombre de acción de siempre («registro» + solicitud: true): el servidor guarda el pedido y le deja al equipo
    // una tarjeta en la Oficina. No crea ninguna cuenta.
    await api({{ accion: "registro", solicitud: true, nombre: $("#rNombre").value, negocio: $("#rNegocio").value, whatsapp: $("#rWhatsapp").value, correo: $("#rCorreo").value, vertical: $("#rVertical").value, idioma: IDIOMA, acepta: true, sitio: $("#rSitio").value || undefined }});
    const ok = $("#rListo"); ok.textContent = TXT.f_listo + " " + TXT.f_listo2; const a = document.createElement("a"); a.href = "../cuenta/?lang=" + IDIOMA; a.textContent = TXT.f_listo_l; ok.appendChild(a);
    ok.hidden = false; b.hidden = true; $("#rNota").hidden = true; if (window.cwMedir) window.cwMedir("Lead");
  }} catch (x) {{ mostrar(x.message); b.disabled = false; b.textContent = antes; }}
}});

// «Instalar Digital Whisper» (assets/instalar.js): para quien ya es cliente. Solo se muestra si este navegador puede instalarla.
(() => {{
  const b = $("#yaInstalar"), I = window.InstalarDW; if (!b || !I) return;
  const ver = () => {{ b.hidden = I.instalada() || !(I.evento() || ["safari", "firefox", "ios"].includes(I.navegador)); }};
  I.alCambiar(ver); ver();
}})();

AgenteEscucha({{ api: API, accion: "agente_publico", idioma: IDIOMA, clave: "dw", titulo: "Digital Whisper", boton: TXT.ag_boton, saludo: TXT.ag_saludo, sugerencias: TXT.ag_sug, datos: () => ({{ idioma: IDIOMA }}) }});
</script>
<script src="/assets/cookies.js?v=3" defer></script>
</body>
</html>
'''

for l, t in T.items():
    ruta = f"{REPO}/{t['dir']}/index.html"
    try: org = org_de(open(ruta, encoding='utf-8').read())
    except Exception: org = ORG
    open(ruta, 'w', encoding='utf-8').write(pagina(t, org))
    print('escrita', ruta)
