/**
 * Tests about hearing recording snippets.
 */
context("Recordings", function () {
  describe("On the search page", () => {
    it("should display for words", () => {
      cy.intercept("https://speech-db.altlab.app/maskwacis/api/bulk_search?*", {
        fixture: "recording/bulk_search/wâpamêw-asawâpamêw.json",
      }).as("bulkSearch");

      // 'wâpamêw' is the word that we have a bunch of recordings for
      cy.visitSearch("wâpamêw");
      cy.wait("@bulkSearch");

      // Play the recording:
      cy.contains(".definition-title", "wâpamêw")
        .find("button[data-cy=play-recording]")
        .click();
    });
  });

  describe("On the definition page", () => {
    beforeEach(() => {
      // Intercept calls to our API
      cy.intercept(
        "https://speech-db.altlab.app/maskwacis/api/bulk_search?*q=w%C3%A2pam%C3%AAw*",
        {
          fixture: "recording/bulk_search/wâpamêw.json",
        }
      ).as("recordingsResults");
    });

    it("lists speakers when the source transcribes ý as y", () => {
      cy.intercept("https://speech-db.altlab.app/moswacihk/api/bulk_search?*", {
        body: { matched_recordings: [], not_found: [] },
      });
      cy.intercept("https://speech-db.altlab.app/maskwacis/api/bulk_search?*", {
        body: {
          matched_recordings: [
            {
              wordform: "pacipayiw",
              speaker_name: "Test speaker",
              language: ["Test"],
              recording_url: "/test.m4a",
            },
          ],
          not_found: [],
        },
      });
      cy.visitLemma("pacipaýiw");
      cy.get("[data-cy=play-recording]").first().click();
      cy.get("[data-cy=recordings-dropdown] option")
        .should("have.length", 1)
        .and("contain", "Test speaker");
    });

    it("should play a recording via a 🔊 icon", function () {
      // Get to the definition/paradigm page for "wâpamêw"
      cy.visitLemma("wâpamêw");
      cy.wait("@recordingsResults");

      // And we should be able to click it.
      cy.get("[data-cy=play-recording]").click();

      // Note: figuring out if the audio actually played is... involved,
      // and error-prone, so it is not tested.
      // If you *want* to mock the Audio constructor... I mean, you can...
      // https://github.com/cypress-io/cypress/issues/1750#issuecomment-390751415
    });

    it("should display the lemma's multiple speakers when the speaker icon is clicked", () => {
      // 'wâpamêw' is the word that we have a bunch of recordings for
      cy.visitLemma("wâpamêw");
      cy.wait("@recordingsResults");

      // Play the recording to get the full list of speakers.
      cy.get("[data-cy=play-recording]").click();

      // the names of the speakers should appear on the page in a dropdown list (select tag)
      cy.get("[data-cy=multiple-recordings]").find("select");
    });

    it("should play an individual speaker's pronounciation of the word when the speaker's name is clicked", () => {
      // 'wâpamêw' is the word that we have a bunch of recordings for
      cy.visitLemma("wâpamêw");
      cy.wait("@recordingsResults");

      // Play the recording to get the full list of speakers.
      cy.get("[data-cy=play-recording]").click();

      // the names of the speakers should appear on the page via the select tag
      cy.get("[data-cy=multiple-recordings]").find("button");

      // clicking the 'play' button should output sound
      cy.get("[data-cy=play-selected-speaker]").click();
    });

    it("should open a link to the speaker's webpage in a new tab", () => {
      // 'wâpamêw' is the word that we have a bunch of recordings for
      cy.visitLemma("wâpamêw");
      cy.wait("@recordingsResults");

      // Play the recording to get the full list of speakers.
      cy.get("[data-cy=play-recording]").click();

      // the name of the speaker should appear as a link:
      cy.get("a[data-cy=learn-about-speaker]")
        // clicking the link should open a new tab
        .should("have.attr", "target", "_blank");
    });

    it("should display and play recordings inside the paradigm", function () {
      // Get to the definition/paradigm page for "wâpamêw"
      cy.setCookie("paradigm_audio", "yes");
      cy.visitLemma("wâpamêw");
      cy.wait("@recordingsResults");

      // And we should be able to click it.
      cy.get(
        "div[data-cy=play-paradigm-recording][data-inflection=wâpamêw]"
      ).click();

      // Note: figuring out if the audio actually played is... involved,
      // and error-prone, so it is not tested.
      // If you *want* to mock the Audio constructor... I mean, you can...
      // https://github.com/cypress-io/cypress/issues/1750#issuecomment-390751415
    });
  });

  describe("When there are no recordings available", () => {
    // See: https://github.com/UAlbertaALTLab/morphodict/issues/918
    it("should not show a play button", () => {
      const lemma = "kotiskâwêw";

      cy.intercept("https://speech-db.altlab.app/maskwacis/api/bulk_search?*", {
        // A valid response, but the lemma is simply not found:
        statusCode: 200,
        body: {
          matched_recordings: [],
          not_found: [lemma],
        },
      }).as("recordingsResultsNotFound");

      cy.visitLemma(lemma);
      cy.wait("@recordingsResultsNotFound");
      // Wait just a smidge for any asynchronous stuff to resolve:
      cy.wait(5);

      cy.get("[data-cy=play-recording]").should("not.exist");
    });
  });
});
