UPDATE records
SET data = json_set(data, '$.ticketUrl', 'https://pixta.me/galhos-producoes/sislop-nomebom'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = '2ef72576-7591-5376-8259-ca8433b2c2b2'
  AND kind = 'shows';

INSERT OR IGNORE INTO records (id, kind, data, updated_by)
VALUES (
  '71bd4b5c-7db8-40df-829b-f0a495a39708',
  'shows',
  json_object(
    'title', 'Sislop no Circuito Cena BR #10 — Seletivas',
    'date', '2026-12-27',
    'location', 'Jai Club · Rua Vergueiro, 2676 — Vila Mariana, São Paulo/SP',
    'eventType', 'Show',
    'status', 'Confirmado',
    'published', json('true'),
    'origin', 'Informado pela banda',
    'body', 'O evento começa às 14h. Horário da apresentação da Sislop a confirmar. A seletiva vale uma vaga no Cena BR Fest 2027, previsto para 30/01/2027. A participação da Sislop no festival ainda não está confirmada.'
  ),
  'sistema'
);
