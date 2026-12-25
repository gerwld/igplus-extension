//   - This file is part of IGPlus Extension
//  <https://github.com/ptjaworski/IGPlus-extension/blob/main/README.md>,
//   - Copyright (C) 2023-present IGPlus Extension
//   -
//   - IGPlus Extension is a software: you can redistribute and modify (for contribution purposes) under the terms of the Creative Commons 
//   - Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0) License.
//
//   - IGPlus Extension is distributed in the hope that it will be useful,
//   - but WITHOUT ANY WARRANTY; without even the implied warranty of
//   - MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
//   - Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0) License for more details.
//   -
//   - You should have received a copy of the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0) License
//   - along with IGPlus Extension.  If not, see <https://creativecommons.org/licenses/by-nc-nd/4.0/>.

(() => {
  "use strict";
  (() => {
    document.addEventListener("DOMContentLoaded", () => {
      const container = document.getElementById("l3_settings");
      const main_nav = document.getElementById("header_nav");
      const lang_set = document.getElementById("lang_set");


      // Typing challenge: when enabled, guards every change that loosens a restriction, including turning itself off
      const COSMETIC_OPTIONS = ["counters_gray", "grayscale", "square_shaped"];
      const challenge_toggle = container.querySelector('input[name="typing_challenge"]');
      const challenge = document.getElementById("challenge");
      const challenge_text = challenge.querySelector("p").textContent;
      const challenge_input = challenge.querySelector("textarea");
      let guardedControl = null;
      let challengePassed = false;

      document.addEventListener("click", (event) => {
        const { target } = event;
        const enabled = challenge_toggle.checked || target === challenge_toggle;
        const loosens =
          target.type === "checkbox"
            ? !target.checked && !COSMETIC_OPTIONS.includes(target.name)
            : target.dataset.action === "disabled" && !document.body.classList.contains("disabled");
        if (!enabled || !loosens || challengePassed) return;

        event.preventDefault();
        event.stopPropagation();
        guardedControl = target;
        challenge_input.value = "";
        challenge_input.classList.remove("wrong");
        challenge.showModal();
      }, true);

      challenge_input.addEventListener("beforeinput", (event) => {
        if (["insertFromPaste", "insertFromDrop"].includes(event.inputType)) event.preventDefault();
      });

      challenge_input.addEventListener("input", () => {
        challenge_input.classList.toggle("wrong", !challenge_text.startsWith(challenge_input.value));
        if (challenge_input.value !== challenge_text) return;
        challenge.close();
        challengePassed = true;
        guardedControl.click();
        challengePassed = false;
      });

      // Disable stories logic
      function disableStories(state) {
        const mp_item = container.querySelector('input[name="mp_disable_stories"]');
        if (state?.ev_disable_stories) {
          mp_item.setAttribute("disabled", true);
          chrome.storage.local.set({ formState: { ...state, ev_disable_stories: true, mp_disable_stories: true } });
        } else mp_item.disabled = false;
      }

      // Nav to direct logic
      function navToDirect(state) {
        const mp_item = container.querySelector('input[name="mp_disable_recs"]');
        if (state?.nav_to_messages_first) {
          mp_item.setAttribute("disabled", true);
          chrome.storage.local.set({ formState: { ...state, nav_to_messages_first: true, mp_disable_recs: true } });
        } else mp_item.disabled = false;
      }

      // Listen for changes in chrome.storage.local
      let prevstate;
      chrome.storage.local.onChanged.addListener((changes, namespace) => {
        if (
          changes.formState &&
          changes.formState.newValue &&
          JSON.stringify({ ...changes.formState.newValue }) !== prevstate
        ) {
          prevstate = JSON.stringify({ ...changes.formState.newValue });
          initializeUpdate();
        }
      });

      // Defining a custom event object
      const formStateChangeEvent = new CustomEvent("formStateChange");


      // Function to dispatch the custom event
      function dispatchFormStateChangeEvent() {
        window.dispatchEvent(formStateChangeEvent);
      }

      function initializeUpdate() {
        console.log("rerender popup");
        // Retrieve state from extension storage or use the initial state
        chrome.storage.local.get("formState", (result) => {
          let state = result.formState ? result.formState : {};
          disableStories(state);
          navToDirect(state);

          if (!result.formState) {
            chrome.storage.local.set({ formState: state }, () => {
              dispatchFormStateChangeEvent();
            });
          }

          // Function to update the state object and form inputs
          function updateState(event) {
            const input = event.target;
            const value = input.type === "checkbox" ? input.checked : input.value;
            state[input.name] = value;

            // Save the updated state to extension storage
            chrome.storage.local.set({ formState: state }, () => {
              dispatchFormStateChangeEvent();
            });
          }

          // Function to update form inputs based on the state object
          function updateFormInputs() {
            const inputs = document.querySelectorAll("input, select");
            for (let i = 0; i < inputs.length; i++) {
              const input = inputs[i];
              if (input.type === "checkbox") {
                input.checked = state[input.name] || false;
              } else {
                input.value = state[input.name] || "";
              }
            }
          }

          //Function to update lang state
          function updateLangState(e) {
            state["lang_set"] = e.target.value || "en";
            console.log(e.target.value);
            // Save the updated state to extension storage
            chrome.storage.local.set({ formState: state }, () => {
              dispatchFormStateChangeEvent();
            });
          }

          // Function to update menu classes based on the state object
          function updateMenu() {
            //dark mode
            if (state["dark_mode"]) document.documentElement.classList.add("dark_mode");
            else document.documentElement.classList.remove("dark_mode");
            //disable or enable plugin
            if (state["disabled"]) document.body.classList.add("disabled");
            else document.body.classList.remove("disabled");
          }

          //Function to update menu state
          function updateMenuState(e) {
            let action = e.target.getAttribute("data-action");
            if (action) {
              state[action] = !state[action];
            }
            // Save the updated state to extension storage
            chrome.storage.local.set({ formState: state }, () => {
              dispatchFormStateChangeEvent();
            });
          }

          // Add event listener to each input and update the state
          const inputs = container.querySelectorAll("input, select");
          inputs.forEach((input) => {
            if (input.type === "checkbox") {
              input.addEventListener("change", updateState);
            } else input.addEventListener("input", updateState);
          });

          //Add event listener to header nav & lang change
          main_nav.addEventListener("click", updateMenuState);
          lang_set.addEventListener("change", updateLangState);
          // Initialize the form inputs based on the state
          updateFormInputs();
          updateMenu();
        });
      }

      initializeUpdate();
    });
  })();
})();

