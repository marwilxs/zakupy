# Nasze Zakupy

Wspólna lista zakupów domowych dla dwóch osób — działa w Safari na iPhonie, można ją dodać do ekranu początkowego.

- Każdy dopisuje, czego brakuje; lista grupuje produkty po działach sklepu.
- Apka ostrzega przed duplikatami („jogurt” już jest na liście).
- W sklepie odhaczasz — u drugiej osoby znika od razu.
- „Jestem w sklepie” pokazuje drugiej osobie, że robisz zakupy.

Dane: Firebase Firestore (projekt `zakupy-domowe-9bc82`), logowanie anonimowe.
Dostęp do listy ma każdy, kto zna link z identyfikatorem listy (`#l=...`). Reguły: `firestore.rules`.
