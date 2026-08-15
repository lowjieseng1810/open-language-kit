import type { CourseLevel, DictionaryWord, LanguageManifest } from "./schema";

export async function loadCatalog(): Promise<LanguageManifest[]> {
  const index = await fetch(`${import.meta.env.BASE_URL}languages/index.json`).then((r) => r.json());
  const manifests = await Promise.all(
    index.languages.map((entry: { path: string }) =>
      fetch(`${import.meta.env.BASE_URL}${entry.path}`).then((r) => r.json())
    )
  );
  return manifests as LanguageManifest[];
}

export async function loadCourse(id: string): Promise<Record<string, CourseLevel>> {
  return fetch(`${import.meta.env.BASE_URL}languages/${id}/course.json`).then((r) => r.json());
}

export async function loadDictionary(id: string): Promise<DictionaryWord[]> {
  const data = await fetch(`${import.meta.env.BASE_URL}languages/${id}/dictionary.json`).then((r) =>
    r.json()
  );
  return data.words as DictionaryWord[];
}
