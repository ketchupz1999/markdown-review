export const isPending = note => !note.idea && !note.resolved;

export function reviewPrompt(path, notes) {
  const comments = notes
    .filter(isPending)
    .sort((a, b) =>
      (a.slideIndex ?? Number.MAX_SAFE_INTEGER) - (b.slideIndex ?? Number.MAX_SAFE_INTEGER) ||
      (a.start ?? 0) - (b.start ?? 0) ||
      (a.created ?? 0) - (b.created ?? 0)
    );
  const header = [
    "I've left review comments on `" + path + "`. Please revise the document to address them.",
    "",
    "Edit the file directly. Don't add annotations, comments, or replies — just make the changes.",
    "If you disagree with a comment or need clarification, tell me instead of guessing."
  ].join('\n');
  const entries = comments.map((note, i) => {
    const prefix = note.location ? '[' + note.location + '] ' : '';
    const target = note.quote
      ? 'On: "' + note.quote + '"'
      : note.target
        ? 'On: ' + note.target
        : 'On: (整页)';
    return (i + 1) + '. ' + prefix + target + '\n' +
      note.text.split(/\r?\n/).map(line => '   > ' + line).join('\n');
  });
  return [header, ...entries].join('\n\n');
}
