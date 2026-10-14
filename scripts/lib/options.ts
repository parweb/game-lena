// Ce que les scripts de vérification ont en commun : leurs ports, la taille de
// la fenêtre de bureau, la lecture des ids de jeux demandés
import { games } from "../../shared/catalog";

// Le port où chaque script lance son serveur, quand CHECK_PORT ne le dit pas.
// Chacun a le sien : deux scripts lancés en même temps ne se gênent pas, et
// startServer refuse un port déjà pris plutôt que de vérifier le serveur d'un
// autre.
//
// `bun run check` lance ses étapes sur ces ports décalés de CHECK_PORT_OFFSET :
// la boucle complète peut tourner pendant qu'on lance à la main l'un de ces
// scripts sur son port habituel.
export const DEFAULT_PORTS = {
  "check-app --tablet": 10193,
  "check-app --production": 10194,
  "check-stars": 10195,
  previews: 10196,
  "check-games": 10197,
  snapshot: 10198,
  "check-app": 10199,
} as const;

export const CHECK_PORT_OFFSET = 100;

export type PortName = keyof typeof DEFAULT_PORTS;

export function portFor(name: PortName): number {
  return Number(process.env.CHECK_PORT) || DEFAULT_PORTS[name];
}

// La fenêtre d'un ordinateur de bureau
export const DESKTOP_VIEWPORT = { width: 1280, height: 720 } as const;

// CHECK_PROFILE=1 : afficher où passe le temps
export const PROFILE = Boolean(process.env.CHECK_PROFILE);

/**
 * Les ids de jeux donnés en arguments (tout ce qui ne commence pas par --).
 * Un id absent du catalogue arrête le script : sans cela, une faute de frappe
 * ferait vérifier un jeu qui n'existe pas, ou rien du tout.
 */
export function requestedGameIds(args: string[]): string[] {
  const requested = args.filter((arg) => !arg.startsWith("--"));
  const unknown = requested.filter(
    (id) => !games.some((game) => game.id === id),
  );
  if (unknown.length > 0) {
    console.error(`❌ Jeux inconnus du catalogue : ${unknown.join(", ")}`);
    process.exit(1);
  }
  return requested;
}
