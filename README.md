# PawPals: meet your match, sponsor their care

PawPals is an entry for the PetFinder.my AI Fur Good hackathon on Kaggle. It turns browsing rescue pets into a habit that pays for their care.

- **For donors:** personality flashcards, a 5-question match quiz, monthly or one-off sponsorship, a daily "meal" card, streaks and badges.
- **For rescuers:** PawCoach scores a pet photo, explains what to fix, finds a better crop, makes an adoption poster with a donation QR code, and publishes the pet as a PawPals card.

All AI runs in the browser with [onnxruntime-web](https://onnxruntime.ai/), so photos never leave the device and there is no server.

Payments in this demo are simulated. No money is charged.

## Models

The models are trained in the Kaggle notebook "PawPals - photo coach and pet personality cards":

- `public/model/pawcoach.onnx`: a frozen EfficientNet-B0 (ImageNet weights, Apache-2.0) with ridge and logistic heads for photo appeal, 12 composition flags and a pet check. The final linear layers are int8 quantized (17.5 MB).
- `public/data/pawpals_models.json`: keyword lists and a TF-IDF and logistic regression model for the five personality types, plus a small wait-risk model.

## Demo data

The demo cards show 60 pets from the PetFinder.my Adoption Prediction dataset on Kaggle, used with attribution for demonstration only. That data file is not in this branch's source; it is only included in the built demo site. To run the app locally, export `pawpals_demo.json` from the notebook into `public/data/`.

## Run locally

```
npm install
npm run dev
```

## License

The code is MIT licensed. The PetFinder.my data stays under the competition's terms.
