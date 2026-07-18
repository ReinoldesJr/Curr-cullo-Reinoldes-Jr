# API Reference

## Contact Form

**POST** `/api/contact`

```json
{
  "name": "string",
  "email": "email",
  "message": "string"
}
```

**Response** `200`
```json
{
  "success": true,
  "message": "Mensagem enviada com sucesso"
}
```

## Services

**GET** `/api/services`

Returns list of offered services with descriptions and pricing.
