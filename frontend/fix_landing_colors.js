import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.join(__dirname, 'src', 'pages', 'LandingPage.jsx');
if (!fs.existsSync(filePath)) {
    console.error("Arquivo não encontrado!");
    process.exit(1);
}

let content = fs.readFileSync(filePath, 'utf8');

// 1. FUNDOS (Backgrounds)
content = content.replace(/bg-\[\#020617\]/g, 'bg-fundo');
content = content.replace(/bg-\[\#01040f\]/g, 'bg-fundo');
content = content.replace(/bg-black\/40/g, 'bg-imperial/90');
content = content.replace(/bg-\[\#050b1d\]/g, 'bg-imperial');

// 2. TEXTOS (Typography) - Trocando as classes literais pelas variáveis
content = content.replace(/text-white/g, 'text-texto-main');
content = content.replace(/text-slate-300/g, 'text-texto-main');
content = content.replace(/text-slate-200/g, 'text-texto-main');
content = content.replace(/text-slate-400/g, 'text-texto-sec');
content = content.replace(/text-slate-500/g, 'text-texto-sec');

// 3. DESTAKES (Accents & IA) - Usando Verde Octa
content = content.replace(/text-emerald-500/g, 'text-octa');
content = content.replace(/text-emerald-400/g, 'text-octa');
content = content.replace(/text-emerald-300/g, 'text-octa');
content = content.replace(/text-\[\#00FF33\]/g, 'text-octa');

// 4. BOTÕES E CTAS (Interação) - Usando Verde CTA
content = content.replace(/bg-emerald-500/g, 'bg-cta');
content = content.replace(/hover:bg-emerald-400/g, 'hover:bg-cta-hover');

// 5. BORDAS
content = content.replace(/border-white\/5/g, 'border-texto-sec/20');
content = content.replace(/border-white\/10/g, 'border-texto-sec/30');

// 6. CASOS ESPECIAIS (Onde o texto DEVE ser branco/gelo sobre fundo escuro ou verde)
// Botões verdes devem ter texto branco (Gelo)
content = content.replace(/text-\[\#020617\]/g, 'text-gelo');

// Hero section gradient fix
content = content.replace(/from-\[\#020617\]/g, 'from-fundo');
content = content.replace(/via-\[\#020617\]\/50/g, 'via-fundo/50');

fs.writeFileSync(filePath, content);
console.log("Paleta Institucional aplicada na LandingPage com sucesso via ESM.");
