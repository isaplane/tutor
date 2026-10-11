/** Compile-only feasibility artifact, never loaded as a plugin. */
import { App, Editor, MarkdownFileInfo, MarkdownView, Plugin, TFile } from "obsidian";

export function inspectPublicSurfaces(app: App, plugin: Plugin, file: TFile): void {
  plugin.addCommand({
    id: "phase0-api-probe",
    name: "Phase 0 API probe",
    editorCallback(editor: Editor, view: MarkdownView | MarkdownFileInfo) {
      const current: string = editor.getValue();
      const position = editor.getCursor();
      editor.replaceRange("", position, position);
      void current;
      void view.file;
    },
  });
  void app.vault.process(file, current => current);
  void app.fileManager.processFrontMatter(file, properties => {
    void properties;
  });
  void app.vault.adapter.append("Records/probe.jsonl", "");
  plugin.registerEvent(app.vault.on("rename", (_file, _oldPath) => {}));
  const secretIds: string[] = app.secretStorage.listSecrets();
  void secretIds;
  const registerBase: Plugin["registerBasesView"] = plugin.registerBasesView;
  void registerBase;
}
