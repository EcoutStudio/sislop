import {test,expect} from '@playwright/test';
test('afinador abre no celular, troca afinação e guarda a escolha',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/afinador/');
 await expect(page.getByRole('button',{name:'Começar a afinar'})).toBeVisible();await expect(page.locator('.string')).toHaveCount(6);
 await page.locator('#open-tunings').click();await page.locator('[data-instrument=baixo]').click();await page.locator('[data-pick="baixo:3"]').click();
 await expect(page.locator('#tuning-name')).toHaveText('Drop D');await expect(page.locator('.string')).toHaveCount(4);
 await page.reload();await expect(page.locator('#instrument-name')).toHaveText('Baixo 4 cordas');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
