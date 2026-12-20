import { ErrorState } from "@/components/dossier/ErrorState";

export default function InvalidProfileNotFound() {
  return (
    <>
      {/* metadata não vale em not-found; a tag <title> é levada para o <head> pelo React. */}
      <title>Dossiê indisponível · Profile Gamer</title>
      <ErrorState code="INVALID_INPUT" />
    </>
  );
}
