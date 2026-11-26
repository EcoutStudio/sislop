import {test,expect} from '@playwright/test';

test('agenda pública exibe ingressos e diferencia o início da seletiva do horário da banda',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-01T15:00:00Z'));
 await page.goto('/');

 const curitiba=page.locator('.show-row').filter({has:page.getByRole('heading',{name:'Sislop em Curitiba · Puple Reis',exact:true})});
 await expect(curitiba.locator('time')).toHaveAttribute('datetime','2026-12-12');
 await expect(curitiba).toContainText('20:00 — 21:00');
 await expect(curitiba.getByRole('link',{name:'Ingressos',exact:true})).toHaveAttribute('href','https://pixta.me/galhos-producoes/sislop-nomebom');

 const seletiva=page.locator('.show-row').filter({has:page.getByRole('heading',{name:'Sislop no Circuito Cena BR #10 — Seletivas',exact:true})});
 await expect(seletiva.locator('time')).toHaveAttribute('datetime','2026-12-27');
 await expect(seletiva).toContainText('Jai Club · Rua Vergueiro, 2676 — Vila Mariana, São Paulo/SP');
 await expect(seletiva).toContainText('O evento começa às 14h. Horário da apresentação da Sislop a confirmar.');
 await expect(seletiva).toContainText('Cena BR Fest 2027, previsto para 30/01/2027. A participação da Sislop no festival ainda não está confirmada.');
 await expect(seletiva.locator('.show-schedule')).toBeEmpty();
 await expect(page.locator('#shows-list .show-row h3').filter({hasText:/semifinal|\bfinal\b|Cena BR Fest/i})).toHaveCount(0);
});
