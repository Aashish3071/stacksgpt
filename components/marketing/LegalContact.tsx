import { CONTACT_EMAIL, LEGAL_ADDRESS, LEGAL_NAME } from "@/app/site";

/** Who runs StacksGPT and how to reach them, for the legal pages. */
export function LegalContact() {
  return (
    <p>
      {LEGAL_NAME}
      {LEGAL_ADDRESS && (
        <>
          <br />
          {LEGAL_ADDRESS}
        </>
      )}
      <br />
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    </p>
  );
}
