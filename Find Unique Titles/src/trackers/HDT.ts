import {
  parseCodec,
  parseResolution,
  parseSize,
  parseTags,
  parseYearAndTitle,
} from "../utils/utils";
import {
  Category,
  MetaData,
  Request,
  SearchResult,
  toGenerator,
  AbstractTracker
} from "./tracker";
import { insertAfter } from "common/dom";

const parseCategory = (line: Element | null): Category | undefined  => {
  const alt = line?.querySelector("td:first-child img")?.getAttribute("alt") ?? "";
  if (alt.startsWith("TV Show")) return Category.TV;
  if (alt.startsWith("Movie")) return Category.MOVIE;
  if (alt.startsWith("Music")) return Category.MUSIC;
  if (alt.startsWith("XXX")) return Category.XXX;
  return undefined;
};

export default class HDT extends AbstractTracker {
  canBeUsedAsSource(): boolean {
    return true;
  }

  canBeUsedAsTarget(): boolean {
    return false;
  }

  canRun(url: string): boolean {
    return url.includes("hd-torrents.org");
  }

  async* getSearchRequest(): AsyncGenerator<MetaData | Request, void, void> {
    const requests: Array<Request> = [];
    document
      .querySelectorAll("table.mainblockcontenttt tr td b a[href^=\"details.php?id=\"][onmouseover]")
      ?.forEach((element: Element) => {
        const onmouseover = element.getAttribute("onmouseover") ?? "";
        const imdbMatch = onmouseover.match(/cache\/imdb\/images\/(\d+)\.jpg/);
        const imdbId = imdbMatch ? `tt${imdbMatch[1]}` : null;
        const torrentTitle = element.textContent?.trim() ?? "";
        const { title, year } = parseYearAndTitle(torrentTitle);
        const line = element.closest("tr");
        const size = parseSize(element.closest("td")?.parentElement?.children[7]?.textContent as string);

        const request: Request = {
          torrents: [
            {
              size,
              tags: parseTags(torrentTitle),
              resolution: parseResolution(torrentTitle),
              container: parseCodec(torrentTitle),
              dom: element as HTMLElement,
            }
          ],
          dom: [line as HTMLElement],
          imdbId,
          title,
          year,
          category: parseCategory(line),
        };
        requests.push(request);
      });

    yield* toGenerator(requests);
  }

  name(): string {
    return "HDT";
  }

  async search(request: Request): Promise<SearchResult> {
    return SearchResult.NOT_CHECKED;
  }

  insertTrackersSelect(select: HTMLElement): void {
    const element = document.querySelectorAll("#tsform");
    insertAfter(select, element[0] as HTMLElement);
  }
}