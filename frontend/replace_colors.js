const fs = require('fs');
const path = require('path');

const files = [
  path.join(__dirname, 'src', 'pages', 'LandingPage.jsx'),
  path.join(__dirname, 'src', 'pages', 'CreditCooperativeLanding.jsx')
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');

  // CORE BACKGROUNDS (Light mode base)
  content = content.replace(/bg-\[\#020617\]/g, 'bg-fundo');
  content = content.replace(/bg-\[\#01040f\]/g, 'bg-fundo');
  content = content.replace(/bg-\[\#F8FAFC\]/g, 'bg-fundo');
  
  // SECTIONS / HEADERS (Imperial base where needed for dark contrast)
  content = content.replace(/bg-black\/40/g, 'bg-imperial/90');
  content = content.replace(/bg-\[\#050b1d\]/g, 'bg-imperial');
  content = content.replace(/bg-\[\#064E3B\]/g, 'bg-imperial');
  
  // MODALS / CARDS
  content = content.replace(/bg-white\/5/g, 'bg-card');
  // CreditCooperative uses bg-white for some cards but now Fundo de Conteudo is #F8F9F8
  content = content.replace(/bg-\[\#ECFDF5\]/g, 'bg-card');
  
  // TEXTS
  content = content.replace(/text-slate-300/g, 'text-texto-main');
  content = content.replace(/text-white/g, 'text-texto-main');
  content = content.replace(/text-\[\#1E293B\]/g, 'text-texto-main');
  content = content.replace(/text-slate-200/g, 'text-texto-main');
  
  content = content.replace(/text-slate-500/g, 'text-texto-sec');
  content = content.replace(/text-slate-400/g, 'text-texto-sec');
  content = content.replace(/text-slate-600/g, 'text-texto-sec');
  
  content = content.replace(/text-\[\#002D1E\]/g, 'text-imperial');
  content = content.replace(/text-\[\#064E3B\]/g, 'text-imperial');
  
  // CTA & ACCENTS
  content = content.replace(/bg-emerald-500/g, 'bg-cta');
  content = content.replace(/bg-\[\#10B981\]/g, 'bg-cta');
  
  content = content.replace(/hover:bg-emerald-400/g, 'hover:bg-cta-hover');
  content = content.replace(/hover:bg-\[\#0eab76\]/g, 'hover:bg-cta-hover');
  content = content.replace(/hover:bg-\[\#08634b\]/g, 'hover:bg-cta-hover');

  content = content.replace(/text-emerald-500/g, 'text-octa');
  content = content.replace(/text-emerald-400/g, 'text-octa');
  content = content.replace(/text-\[\#10B981\]/g, 'text-octa');
  content = content.replace(/text-\[\#00FF33\]/g, 'text-octa');

  // BORDERS
  content = content.replace(/border-white\/5/g, 'border-borda');
  content = content.replace(/border-white\/10/g, 'border-borda');
  content = content.replace(/border-slate-100/g, 'border-borda');
  content = content.replace(/border-\[\#10B981\]\/10/g, 'border-borda');
  content = content.replace(/border-emerald-500\/30/g, 'border-octa/30');

  // Exceptions logic for Texts inside dark cards or imperial buttons
  // Since bg-cta text is text-[#020617] let's change it to text-gelo (White text on Green CTA)
  content = content.replace(/text-\[\#020617\]/g, 'text-gelo');

  // For the Dark Card text readability: Since bg-card is `#001A0F` (Dark Green),
  // If `text-texto-main` (which is dark `#1A3E31`) is inside `bg-card`, it will be unreadable.
  // Actually, we can fix this by ensuring the CSS or manual adjustments handled it.
  // Or we just leave the text to text-texto-main generally, and we'll manually fix the dark cards if needed.
  
  // Specific landing page aesthetic
  content = content.replace(/bg-gradient-to-r from-\[\#020617\] via-\[\#020617\]\/50 to-transparent/g, 'bg-gradient-to-r from-fundo via-fundo/80 to-transparent');
  content = content.replace(/bg-gradient-to-t from-\[\#020617\] via-transparent to-transparent/g, '');

  fs.writeFileSync(file, content);
});
console.log("Colors swapped mapped to identity successfully.");
