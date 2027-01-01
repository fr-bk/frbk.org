import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Card, Flex, Text } from "@sanity/ui";
import Desktop from "@sanity/icons/Desktop";
import MobileDevice from "@sanity/icons/MobileDevice";
import { previewFields } from "../src/lib/studio.js";

// Ta berre med den statiske visinga. Lat redaktøren opne og lukke
// arkivet, men ikkje følgje lenker ut av utkastet.
function stillPage(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script").forEach((script) => script.remove());
  doc.querySelectorAll("a").forEach((a) => a.removeAttribute("href"));
  return "<!doctype html>" + doc.documentElement.outerHTML;
}

export default function Preview({ document }) {
  const page = previewFields(document.displayed);
  const [showMobile, setMobile] = useState(null);
  const [list, setList] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const pane = useRef(null);
  const frame = useRef(null);
  const scroll = useRef(0);
  const [width, setWidth] = useState(0);
  const empty =
    !page ||
    (page._type === "nyhet" &&
      !page.title &&
      !page.summary &&
      !page.body?.length &&
      !page.heroImageRef?.asset);
  const body = !empty && JSON.stringify({ ...page, list });
  const view = document.displayed?._id?.replace(/^drafts\./, "") + (list ? "-list" : "-page");

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(pane.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    setError(false);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/foerehandsvising/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result = await response.text();
        if (controller.signal.aborted) return;
        // Ved delt vising skal teksten bli ståande medan ein skriv i det andre panelet.
        scroll.current = frame.current?.contentWindow?.scrollY ?? 0;
        setPreview({ html: stillPage(result), view });
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body, retry, view]);

  // Bruk verkelege skjermbreidder, også når redigering og vising står side om side.
  const mobile = showMobile ?? width < 720;
  const screen = mobile ? Math.min(width, 390) : 1280;
  const scale = width ? Math.min(1, width / screen) : 1;
  return (
    <Flex direction="column" height="fill">
      <Card padding={2} borderBottom>
        <Flex align="center" gap={2} wrap="wrap" justify="space-between">
          <Flex gap={1} role="group" aria-label="Skjermstorleik">
            <Button
              icon={MobileDevice}
              text="Mobil"
              mode="bleed"
              selected={mobile}
              aria-pressed={mobile}
              onClick={() => setMobile(true)}
            />
            <Button
              icon={Desktop}
              text="Stor skjerm"
              mode="bleed"
              selected={!mobile}
              aria-pressed={!mobile}
              onClick={() => setMobile(false)}
            />
          </Flex>
          {page?._type === "nyhet" && (
            <Flex gap={1} role="group" aria-label="Nyheit">
              <Button
                text="Saka"
                mode="bleed"
                selected={!list}
                aria-pressed={!list}
                onClick={() => setList(false)}
              />
              <Button
                text="I lista"
                mode="bleed"
                selected={list}
                aria-pressed={list}
                onClick={() => setList(true)}
              />
            </Flex>
          )}
        </Flex>
      </Card>
      <Box ref={pane} flex={1} style={{ position: "relative", overflow: "hidden" }}>
        {empty ? (
          <Box padding={4}>
            <Text role="status">Skriv ein tittel under «Rediger» for å sjå saka her.</Text>
          </Box>
        ) : error ? (
          <Box padding={4}>
            <Text role="alert">Fekk ikkje vist utkastet.</Text>
            <Box marginTop={3}>
              <Button text="Prøv igjen" onClick={() => setRetry(retry + 1)} />
            </Box>
          </Box>
        ) : preview?.view === view && width ? (
          <iframe
            title="Slik ser innhaldet ut på nettsida"
            sandbox="allow-same-origin"
            ref={frame}
            srcDoc={preview.html}
            onLoad={({ currentTarget }) => currentTarget.contentWindow.scrollTo(0, scroll.current)}
            style={{
              display: "block",
              margin: "0 auto",
              border: 0,
              width: screen,
              maxWidth: "none",
              height: 100 / scale + "%",
              transformOrigin: "top left",
              transform: "scale(" + scale + ")",
            }}
          />
        ) : (
          <Box padding={4}>
            <Text role="status">Hentar førehandsvisinga …</Text>
          </Box>
        )}
      </Box>
    </Flex>
  );
}
