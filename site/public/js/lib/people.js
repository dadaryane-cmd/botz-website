/** The founders who handle a service (`services` in content/people.json), in their listed order. */
export const responsibleFor = (people, service) =>
  people.filter((person) => person.services.includes(service))

/** The founders named by `keys` (in that order) who have a photo; unknown keys are skipped. */
export const photographed = (people, keys = []) =>
  keys
    .map((key) => people.find((person) => person.key === key))
    .filter((person) => Boolean(person?.photo))
