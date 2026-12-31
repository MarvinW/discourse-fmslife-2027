// Selon les écrans, Discourse donne le nom du tag ou un objet
export default function nomsTags(topic) {
  return (topic?.tags ?? []).map((tag) => (tag.name ?? tag).toLowerCase());
}
