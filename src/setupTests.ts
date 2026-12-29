import "@testing-library/jest-dom/vitest";

// jsdom has no Blob.text(), which every browser has. Without it any upload fails, so the
// "not a run file" test would pass for the wrong reason.
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};
