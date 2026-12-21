# Zanop Kernel releases API

The website provides a browser-side helper for fetching public releases from
`Zanop-Technologies/zanop-kernel`. Include the script on a page:

```html
<script src="https://zanop-technologies.cc.cd/js/zanop-kernel-api.js"></script>
```

Then call `ZanopKernelAPI.fetchReleases()`. It returns an array in GitHub's
release response format. Pagination is supported with `page` and `perPage`
(1–100):

```js
const releases = await ZanopKernelAPI.fetchReleases({
  page: 1,
  perPage: 30,
});
```

The helper rejects with an error if the request fails, GitHub returns a
non-success status, or the response is invalid. No token is required for this
public repository; GitHub's unauthenticated API rate limits apply.
