// What the merchant ID field does with what the reader types: keep the host,
// accept only a host name, and put it where a page shows {merchant_id}.

/** What a reader pastes, cut down to the host: no scheme, path, port, spaces or final dot. */
export function toHost(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .split(/[/?#]/)[0]
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

// Labels of letters, digits and inner dashes, at least two of them, the last
// one letters only: a domain such as sandbox.ottu.net, never a command.
const HOST = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** Whether the text is a host name, and nothing else. */
export function isHost(text: string): boolean {
  return HOST.test(text);
}

/** The template with each {name} replaced by the value; unchanged while there is no value. */
export function fillValue(template: string, name: string, value: string): string {
  return value ? template.split(`{${name}}`).join(value) : template;
}

/** The value kept in the browser, if it is a host; anything else under the key (an old format, another
 *  script) is ignored, so only a host ever reaches a command. */
export function storedHost(value: string | null): string {
  return value !== null && isHost(value) ? value : "";
}
