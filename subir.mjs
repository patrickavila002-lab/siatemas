// Sobe e instala na VPS com um comando:  node subir.mjs [IP ou usuario@IP]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { definirDominio } from "./definir-dominio.mjs";

const config = fs.existsSync("instalacao.json") ? JSON.parse(fs.readFileSync("instalacao.json", "utf8")) : {};
let alvo = process.argv[2] || config.vps || "";
if (alvo && !alvo.includes("@")) alvo = `root@${alvo}`;
let dominio = config.dominio || fs.readFileSync("src/marca.ts", "utf8").match(/"dominio":\s*"([^"]+)"/)?.[1] || "";
if (!alvo || !dominio || dominio.endsWith(".invalid")) {
  const perguntar = readline.createInterface({ input: process.stdin, output: process.stdout });
  if (!alvo) alvo = (await perguntar.question("IP da sua VPS: ")).trim();
  if (alvo && !alvo.includes("@")) alvo = `root@${alvo}`;
  if (!dominio || dominio.endsWith(".invalid")) {
    dominio = (await perguntar.question("Seu domínio (ex.: suaempresa.com.br): ")).trim().toLowerCase();
    if (/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(dominio)) definirDominio(dominio);
  }
  perguntar.close();
}
if (!/^[a-z_][\w-]*@[a-z0-9][a-z0-9.-]*$/i.test(alvo) || !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(dominio)) {
  console.error("Uso: node subir.mjs IP-DA-VPS");
  process.exit(1);
}

const rodar = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env: { ...process.env, COPYFILE_DISABLE: "1" } });
  if (r.status !== 0) {
    console.error(`Parou em: ${cmd}`);
    process.exit(1);
  }
};

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "subir-"));
const pacote = path.join(pasta, "sistema.tgz");
try {
  console.log("1/3 Compactando");
  rodar("tar", ["-czf", pacote, "--exclude=./node_modules", "--exclude=./.next", "--exclude=./.local", "."]);
  console.log(`2/3 Enviando para ${alvo}`);
  rodar("scp", [pacote, `${alvo}:sistema.tgz`]);
  console.log("3/3 Instalando");
  rodar("ssh", ["-t", alvo, `mkdir -p -m 700 sistema-instalador && tar -xzf sistema.tgz -C sistema-instalador && rm sistema.tgz && cd sistema-instalador && sudo bash instalar-vps.sh ${dominio}`]);
} finally {
  fs.rmSync(pasta, { recursive: true, force: true });
}
