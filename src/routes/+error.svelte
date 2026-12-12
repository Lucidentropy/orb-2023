<PageMeta title="{error_no} {error_msg ?? 'Error'}" noindex />
<svelte:head>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet" />
  <style>
  footer { display:none !important; }
  </style>
  <style lang="scss">
  // Source credit : https://codepen.io/ykadosh/pen/zYNxVKr

  /* latin-ext */
  @font-face {
    font-family: 'Mr Dafoe';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url(https://fonts.gstatic.com/s/mrdafoe/v14/lJwE-pIzkS5NXuMMrFijibIgxC_DZdM.woff2) format('woff2');
    unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF;
  }
  /* latin */
  @font-face {
    font-family: 'Mr Dafoe';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url(https://fonts.gstatic.com/s/mrdafoe/v14/lJwE-pIzkS5NXuMMrFitibIgxC_D.woff2) format('woff2');
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
  }

  /* vietnamese */
  @font-face {
    font-family: 'Exo';
    font-style: normal;
    font-weight: 900;
    font-display: swap;
    src: url(https://fonts.gstatic.com/s/exo/v20/4UaZrEtFpBI4f1ZSIK9d4LjJ4vowOwtmO3ws9Iq2uBiM.woff2) format('woff2');
    unicode-range: U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB;
  }
  /* latin-ext */
  @font-face {
    font-family: 'Exo';
    font-style: normal;
    font-weight: 900;
    font-display: swap;
    src: url(https://fonts.gstatic.com/s/exo/v20/4UaZrEtFpBI4f1ZSIK9d4LjJ4vowOwpmO3ws9Iq2uBiM.woff2) format('woff2');
    unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF;
  }
  /* latin */
  @font-face {
    font-family: 'Exo';
    font-style: normal;
    font-weight: 900;
    font-display: swap;
    src: url(https://fonts.gstatic.com/s/exo/v20/4UaZrEtFpBI4f1ZSIK9d4LjJ4vowOwRmO3ws9Iq2uA.woff2) format('woff2');
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
  }



  body, html {
    width: 100%;
    height: 100%;
    margin: 0;
    overflow: hidden;
  }

  main {
    display: flex;
    align-items: center;
    justify-content: safe center;
    flex-direction: column;
    box-sizing: border-box;
    padding-top: var(--header-h, 0px);
    background: radial-gradient(rgba(#7600bf, 0.5) 0%, transparent 70%), linear-gradient(#0b161e 40%, #202076 70%);
    perspective: 700px;
    font-size: clamp(9px, min(2vw, calc((100vh - var(--header-h, 0px)) / 28)), 20px);
    z-index:0;
    position:fixed;
    top:0;
    left:0;
    width:100vw;
    height:100vh;
  }

  .lines {
    $color: #59c1fe;
    position: absolute;
    width: 130%;
    mask-image: linear-gradient(90deg, transparent, #000 11.5%, #000 88.5%, transparent);
    background: linear-gradient(rgba($color, 0.2) 20%, $color 40%, $color 60%, rgba($color, 0.2) 80%);
    background-size: 1px 10px;
    box-shadow: 0 0 20px rgba($color, 0.4);
    transform: translate(-50%, -50%);
    left: 50%;
    top: 47.5%;
    height:40px;
  }

  h1 {
    position: relative;
    font-family: 'Exo';
    font-size: 6em;
    margin: 0;
    transform: skew(-15deg);
    letter-spacing: 0.03em;
    white-space:nowrap;
    overflow: visible;
    border: none;
    background: none;
    box-shadow: none;
    padding: 0;
    color: white;
    text-shadow: none;
    font-weight: normal;
    margin: 0;
    border-radius: 0;
    line-height: inherit;
    
    &::after {
      content: '';
      position: absolute;
      top: 5px;
      right: 0;
      width: 0.4em;
      height: 0.4em;
      background: 
        radial-gradient(white 3%, rgba(white, 0.3) 15%, rgba(white, 0.05) 60%, transparent 80%),
        radial-gradient(rgba(white, 0.2) 50%, transparent 60%) 50% 50% / 5% 100%,
        radial-gradient(rgba(white, 0.2) 50%, transparent 60%) 50% 50% / 70% 5%;
      background-repeat: no-repeat;
    }


    svg {
      position:absolute;
      top:0;
      left:0;
      overflow: visible;
      
    }
    

    span:not(:last-child) {
      position: relative;
    }

    span:first-child {
      display: block;
      text-shadow: 0 0 0.1em #8ba2d0, 0 0 0.2em black,  0 0 5em #165ff3;
      -webkit-text-stroke: 0.06em rgba(black, 0.5);
    }
    
    span:last-child, svg text {
      position: absolute;
      left: 0;
      top: 0;
      background-image: linear-gradient(#032d50 25%, #00a1ef 35%, white 50%, #20125f 50%, #8313e7 55%, #ff61af 75%);
      -webkit-text-stroke: 0.01em #94a0b9;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
  }

  h2 {
    font-family: 'Mr Dafoe';
    margin: 0;
    font-size: 4.5em;
    margin-top: -0.6em;
    color: white !important;
    text-shadow: 0 0 0.05em #fff, 0 0 0.2em #fe05e1, 0 0 0.3em #fe05e1;
    transform: rotate(-7deg);
    box-shadow:none !important;
    background:none !important;
    animation: neonFlicker 9s steps(1, end) infinite;
  }

  .text-line {
    stroke-dasharray: 500;
    stroke-dashoffset: 500;
    
    animation: dash 5s linear forwards, textGlow 4s infinite;
  }

  .text-line text {
    stroke-dasharray: 500;
    stroke-dashoffset: 500;
    animation: dash 5s linear infinite alternate forwards;
  }

  .error_msg {
    $pink: #ff61af;
    $cyan: #59c1fe;
    position: relative;
    margin: 40px 0;
    max-width: min(840px, 90vw);
    font-family: 'Press Start 2P', monospace;
    font-size: 1.15em;
    line-height: 1.8;
    text-transform: uppercase;
    color: $cyan;
    text-shadow: 0 0 2px #000, 0 2px 0 #0a0214, 0 0 6px rgba($cyan, 0.9), 0 0 14px rgba($cyan, 0.5);
    animation: msgFlicker 6s infinite;

    .prompt {
      color: $pink;
      text-shadow: 0 0 6px rgba($pink, 0.9);
      margin-right: 0.6em;
    }

    .cursor {
      display: inline-block;
      width: 0.8em;
      height: 1em;
      margin-left: 0.3em;
      vertical-align: -0.1em;
      background: $cyan;
      box-shadow: 0 0 8px $cyan;
      animation: msgBlink 1s steps(1) infinite;
    }
  }

  .back_link {
    $pink: #ff61af;
    $cyan: #59c1fe;
    font-family: 'Press Start 2P', monospace;
    font-size: 0.85em;
    text-transform: uppercase;
    text-decoration: none;
    letter-spacing: 0.1em;
    color: $pink;
    text-shadow: 0 0 2px #000, 0 2px 0 #0a0214, 0 0 8px rgba($pink, 0.8);
    padding: 0.6em 0.8em;
    animation: backPulse 2.4s ease-in-out infinite;
    transition: color 0.15s, text-shadow 0.15s;

    &:hover, &:focus-visible {
      color: $cyan;
      text-shadow: 0 0 2px #000, 0 0 10px $cyan, 0 0 20px rgba($cyan, 0.6);
      animation: none;
    }
  }

  @keyframes backPulse {
    50% { opacity: 0.55; }
  }

  @keyframes msgBlink {
    50% { opacity: 0; }
  }

  @keyframes msgFlicker {
    0%, 92%, 100% { opacity: 1; }
    93% { opacity: 0.6; }
    94% { opacity: 1; }
    96% { opacity: 0.75; }
  }

  @keyframes neonFlicker {
    0%, 30%, 33.5%, 61%, 66%, 100% { opacity: 1; text-shadow: 0 0 0.05em #fff, 0 0 0.2em #fe05e1, 0 0 0.3em #fe05e1; }
    30.5% { opacity: 0.35; text-shadow: 0 0 0.02em #fff, 0 0 0.06em rgba(254, 5, 225, 0.4); }
    31.2% { opacity: 0.85; text-shadow: 0 0 0.04em #fff, 0 0 0.12em #fe05e1; }
    32% { opacity: 0.2; text-shadow: none; }
    32.6% { opacity: 1; text-shadow: 0 0 0.08em #fff, 0 0 0.3em #fe05e1, 0 0 0.6em #fe05e1; }
    61.5% { opacity: 0.6; text-shadow: 0 0 0.03em #fff, 0 0 0.1em rgba(254, 5, 225, 0.6); }
    62.2% { opacity: 0.1; text-shadow: none; }
    63.5% { opacity: 0.45; text-shadow: 0 0 0.02em #fff, 0 0 0.08em rgba(254, 5, 225, 0.5); }
    64% { opacity: 0.1; text-shadow: none; }
    64.8% { opacity: 1; text-shadow: 0 0 0.1em #fff, 0 0 0.35em #fe05e1, 0 0 0.7em #fe05e1; }
    65.4% { opacity: 1; text-shadow: 0 0 0.07em #fff, 0 0 0.25em #fe05e1, 0 0 0.45em #fe05e1; }
  }

  @media (prefers-reduced-motion: reduce) {
    .error_msg, .error_msg .cursor, .back_link, h2 { animation: none; }
  }

  @keyframes dash {
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes textGlow {
    0% {
      text-shadow: none;
    }
    10% {
      text-shadow: 0 0 0 transparent;
    }
    20% {
      text-shadow: 0 0 10px #fff;
    }
    35% {
      text-shadow: 0 0 5px #fff;
    }
    50% {
      text-shadow: 0 0 8px #fff;
    }
    80% {
      text-shadow: 0 0 0 transparent;
    }
    100% {
      text-shadow: none;
    }
  }
  </style>
</svelte:head>

<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import RetroRoad from './RetroRoad.svelte';
  import { page } from '$app/state';
  const error_no = $derived(page.status);
  const error_msg = $derived(page.error?.message);
  let horizonLine = $state<HTMLElement>();
  let headerHeight = $state(0);
  let typedCount = $state(0);
  const typedMsg = $derived(
    error_msg && error_msg.length <= 40 ? error_msg.slice(0, typedCount) : error_msg
  );

  $effect(() => {
    const len = error_msg?.length ?? 0;
    if (len > 40 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      typedCount = len;
      return;
    }
    typedCount = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (++typedCount < len) timer = setTimeout(tick, 70);
    };
    timer = setTimeout(tick, 800);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const ro = new ResizeObserver(() => (headerHeight = header.getBoundingClientRect().bottom + window.scrollY));
    ro.observe(header);
    return () => ro.disconnect();
  });
</script>

<main style="max-width:auto !important; --header-h: {headerHeight}px;">
  <RetroRoad anchor={horizonLine} />
  <h1>
    <div class="lines" bind:this={horizonLine}></div>
    <svg height="124" width="1000" stroke="#FFF" fill="none" stroke-width="0.058em" class="text-line">
      <text x="0" y="1.0875em">ERROR {error_no}</text>
    </svg>
    <span>ERROR {error_no}</span>
    <span>ERROR {error_no}</span>
  </h1>
  <h2>Broken in style!</h2>
  {#if error_msg}
    <p class="error_msg">
      <span class="prompt">&gt;</span>{typedMsg}<span class="cursor"></span>
    </p>
  {/if}
  {#if page.error?.stack}
      <pre style="font-size:0.75rem; white-space:pre-wrap; text-align:left; max-width:900px; margin-top:1rem; background:#000; color:#00ff41; border:1px solid #00ff41; border-radius:4px; padding:1rem; box-shadow:0 0 10px #00ff4166; text-shadow:0 0 5px #00ff4166; font-family:monospace; opacity:0.85;">{page.error.stack}</pre>
  {/if}
  <a class="back_link" href="/">&lt; Back</a>
</main>
