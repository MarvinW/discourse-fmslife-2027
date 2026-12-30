import { tracked } from "@glimmer/tracking";

// Ce que le premier message d'un Team Guide met à disposition de la colonne de droite
class EtatGuide {
  @tracked guide = null;
}

export default new EtatGuide();
