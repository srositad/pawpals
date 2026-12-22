# PawPocket: meet rescue pals, sponsor their care

Live demo: https://srositad.github.io/pawpocket/

PawPocket (built on the PawPals models) is an entry for the PetFinder.my AI Fur Good hackathon on Kaggle. It turns browsing rescue pets into a habit that pays for their care.

- **For donors:** collectible personality cards of real rescue pets, a 5-question match quiz, demo monthly or one-time sponsorship, and a virtual world where every sponsored pal lives, with facilities, a shelter album and achievements.
- **For rescuers:** a studio where the AI photo coach scores a pet photo, explains what to fix and finds a better crop, then a live poster editor (1:1, 4:5, 9:16) with a donation QR code, and publishing the pet as a card.

All AI runs in the browser with [onnxruntime-web](https://onnxruntime.ai/), so photos never leave the device and there is no server.

Payments in this demo are simulated. No money is charged.

## Models

The models are trained in the Kaggle notebook "PawPocket - photo coach and pet personality cards":

- `public/model/pawcoach.onnx`: a frozen EfficientNet-B0 (ImageNet weights, Apache-2.0) with ridge and logistic heads for photo appeal, 12 composition flags and a pet check. The final linear layers are int8 quantized (17.5 MB).
- `public/data/pawpals_models.json`: keyword lists and a TF-IDF and logistic regression model for the five personality types, plus a small wait-risk model.

## Demo data

The demo cards show 60 pets from the PetFinder.my Adoption Prediction dataset on Kaggle, used with attribution for demonstration only. That data file is not in this branch's source; it is only included in the built demo site. To run the app locally, export `pawpals_demo.json` from the notebook into `public/data/`.

## Design

The interface follows Celine's PawPocket design (Tailwind CSS, Fredoka and Nunito fonts).

## Run locally

```
npm install
npm run dev
```

## License

The code is MIT licensed. The PetFinder.my data stays under the competition's terms.
