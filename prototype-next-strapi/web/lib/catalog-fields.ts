export const filters = {
  categorie: { label: 'Catégorie', options: { couveuses: 'Couveuses', eclosoirs: 'Éclosoirs', poussinieres: 'Poussinières', batteries: 'Batteries d’élevage', accessoires: 'Accessoires' } },
  espece: { label: 'Espèce', options: { poule: 'Poule', caille: 'Caille', canard: 'Canard', dinde: 'Dinde', autre: 'Autre' } },
  capacite: { label: 'Capacité en œufs', options: { 'moins-50': 'Moins de 50 œufs', '50-150': '50–150 œufs', '151-300': '151–300 œufs', '301-500': '301–500 œufs', 'plus-500': 'Plus de 500 œufs' } },
  automatisation: { label: 'Automatisation', options: { automatique: 'Automatique', 'semi-automatique': 'Semi-automatique', manuel: 'Manuel' } },
  fonctionnalite: { label: 'Fonctionnalités', options: { retournement: 'Retournement automatique', temperature: 'Contrôle de la température', humidite: 'Contrôle de l’humidité', ventilation: 'Ventilation', brumisation: 'Brumisation' } },
  disponibilite: { label: 'Disponibilité', options: { disponible: 'Disponible', 'sur-commande': 'Sur commande', rupture: 'Rupture temporaire', 'a-confirmer': 'À confirmer' } },
  prix: { label: 'Prix', options: { affiche: 'Prix affiché', 'sur-demande': 'Prix sur demande' } },
  usage: { label: 'Usage', options: { 'petit-elevage': 'Petit élevage', professionnel: 'Élevage professionnel', incubation: 'Incubation', eclosion: 'Éclosion', demarrage: 'Démarrage des poussins' } },
  compatibilite: { label: 'Accessoires compatibles', options: { thermostat: 'Thermostat', 'resistance-chauffante': 'Résistance chauffante', 'panier-eclosion': 'Panier d’éclosion', 'plateau-retournement': 'Plateau de retournement', brumisateur: 'Brumisateur' } },
} as const;

export type FilterKey = keyof typeof filters;
export const filterKeys = Object.keys(filters) as FilterKey[];

export function filterOptions(key: FilterKey, accessories?: Record<string, string>): Record<string, string> {
  if (key === 'compatibilite' && accessories) return accessories;
  return filters[key].options;
}
