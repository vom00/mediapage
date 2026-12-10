// Turns a failed Firestore write into a message we are willing to show.
// Our own errors (duplicate pick, full shelf, ...) already carry friendly
// text; Firestore's own ("Missing or insufficient permissions.") do not.
export function writeErrorMessage(error: unknown): string {
  if (error instanceof Error && "code" in error) {
    if (error.code === "unavailable") {
      return "Couldn't reach the server. Check your connection and try again.";
    }
    return "That didn't go through. Try again.";
  }
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Try again.";
}
