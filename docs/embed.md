# Embed contract

Embed `/embed` in an iframe. The only accepted query parameter is `theme=neutral`, which removes the colored brand accent. Unknown parameters have no effect. No prompt values, borrower details, HTML, links, scripts, or model instructions are accepted through the URL. No `postMessage` channel is used.

Example after an approved deployment:

```html
<iframe src="https://APPROVED-HOST/embed?theme=neutral" title="Broker Prompt Lab prompt picker" loading="lazy" style="width:100%;height:650px;border:0"></iframe>
```

The picker is responsive and can grow beyond 650px if its host offers more height. Copy uses the browser clipboard with a selectable text fallback. The host should provide a visible frame title and sufficient height. Deployment URL is intentionally unspecified.
