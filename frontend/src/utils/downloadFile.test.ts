import test from 'node:test';
import assert from 'node:assert/strict';
import { filenameFromContentDisposition } from './downloadFile';

test('filenameFromContentDisposition membaca filename biasa dan terkode', () => {
  assert.equal(
    filenameFromContentDisposition('attachment; filename="laporan-keuangan-sabana_2026-10-01_2026-10-31.pdf"'),
    'laporan-keuangan-sabana_2026-10-01_2026-10-31.pdf'
  );
  assert.equal(filenameFromContentDisposition('attachment; filename=laporan.pdf'), 'laporan.pdf');
  assert.equal(filenameFromContentDisposition("attachment; filename*=UTF-8''laporan%20tenda.pdf"), 'laporan tenda.pdf');
  assert.equal(filenameFromContentDisposition(undefined), null);
  assert.equal(filenameFromContentDisposition('inline'), null);
});
