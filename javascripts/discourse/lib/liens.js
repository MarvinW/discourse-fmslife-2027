import Category from "discourse/models/category";

// Une adresse de catégorie se termine par son numéro : « /c/fm27/challenges/174 »
export function categorieDe(url) {
  const id = url?.match(/^\/c\/.*?(\d+)\/?$/)?.[1];
  return id ? Category.findById(Number(id)) : null;
}

export function recits() {
  return Category.findById(settings.categorie_recits);
}

export function estRecit(categorie) {
  const id = settings.categorie_recits;
  return !!categorie && (categorie.id === id || categorie.parent_category_id === id);
}
