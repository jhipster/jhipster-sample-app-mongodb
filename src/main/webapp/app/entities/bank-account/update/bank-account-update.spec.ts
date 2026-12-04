import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submit } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';

import { provideTranslateService } from '@ngx-translate/core';
import { Subject, from, of } from 'rxjs';

import { IBankAccount } from '../bank-account.model';
import { sampleWithRequiredData } from '../bank-account.test-samples';
import { BankAccountService } from '../service/bank-account.service';

import { BankAccountFormService } from './bank-account-form.service';
import { BankAccountUpdate } from './bank-account-update';

describe('BankAccount Management Update Component', () => {
  let comp: BankAccountUpdate;
  let fixture: ComponentFixture<BankAccountUpdate>;
  let activatedRoute: ActivatedRoute;
  let bankAccountFormService: BankAccountFormService;
  let bankAccountService: BankAccountService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            params: from([{}]),
          },
        },
      ],
    });

    fixture = TestBed.createComponent(BankAccountUpdate);
    activatedRoute = TestBed.inject(ActivatedRoute);
    bankAccountFormService = TestBed.inject(BankAccountFormService);
    bankAccountService = TestBed.inject(BankAccountService);

    comp = fixture.componentInstance;
  });

  describe('ngOnInit', () => {
    it('should update editForm', () => {
      const bankAccount: IBankAccount = { id: '644e9fe4-7b80-43a2-9659-478b6ff178b1' };

      activatedRoute.data = of({ bankAccount });
      comp.ngOnInit();

      expect(comp.bankAccount).toEqual(bankAccount);
    });
  });

  describe('save', () => {
    it('should mark the fields of an invalid form instead of saving it', async () => {
      // GIVEN
      vi.spyOn(comp, 'save');
      activatedRoute.data = of({ bankAccount: null });
      comp.ngOnInit();

      // WHEN
      await submit(comp.editForm);

      // THEN
      expect(comp.editForm().touched()).toBe(true);
      expect(comp.save).not.toHaveBeenCalled();
    });

    it('should save a valid submitted form', async () => {
      // GIVEN
      vi.spyOn(comp, 'save').mockResolvedValue(undefined);
      activatedRoute.data = of({ bankAccount: sampleWithRequiredData });
      comp.ngOnInit();

      // WHEN
      await submit(comp.editForm);

      // THEN
      expect(comp.save).toHaveBeenCalled();
    });

    it('should call update service on save for existing entity', () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      const bankAccount = { id: 'bba7d6f3-2a08-400a-a80f-840fdb3798bd' };
      vi.spyOn(bankAccountFormService, 'getBankAccount').mockReturnValue(bankAccount);
      vi.spyOn(bankAccountService, 'update').mockReturnValue(saveSubject);
      vi.spyOn(comp, 'previousState');
      activatedRoute.data = of({ bankAccount });
      comp.ngOnInit();

      // WHEN
      comp.save();
      saveSubject.next(bankAccount);
      saveSubject.complete();

      // THEN
      expect(bankAccountFormService.getBankAccount).toHaveBeenCalled();
      expect(comp.previousState).toHaveBeenCalled();
      expect(bankAccountService.update).toHaveBeenCalledWith(expect.objectContaining(bankAccount));
    });

    it('should call create service on save for new entity', () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      const bankAccount = { id: 'bba7d6f3-2a08-400a-a80f-840fdb3798bd' };
      vi.spyOn(bankAccountFormService, 'getBankAccount').mockReturnValue({ id: null });
      vi.spyOn(bankAccountService, 'create').mockReturnValue(saveSubject);
      vi.spyOn(comp, 'previousState');
      activatedRoute.data = of({ bankAccount: null });
      comp.ngOnInit();

      // WHEN
      comp.save();
      saveSubject.next(bankAccount);
      saveSubject.complete();

      // THEN
      expect(bankAccountFormService.getBankAccount).toHaveBeenCalled();
      expect(bankAccountService.create).toHaveBeenCalled();
      expect(comp.previousState).toHaveBeenCalled();
    });

    it('should resolve the submission when the service completes without a value', async () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      vi.spyOn(bankAccountFormService, 'getBankAccount').mockReturnValue({ id: null });
      vi.spyOn(bankAccountService, 'create').mockReturnValue(saveSubject);
      activatedRoute.data = of({ bankAccount: null });
      comp.ngOnInit();

      // WHEN
      const result = comp.save();
      saveSubject.complete();

      // THEN
      expect(await result).toBeUndefined();
    });

    it('should not go back on error', () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      const bankAccount = { id: 'bba7d6f3-2a08-400a-a80f-840fdb3798bd' };
      vi.spyOn(bankAccountService, 'update').mockReturnValue(saveSubject);
      vi.spyOn(comp, 'previousState');
      activatedRoute.data = of({ bankAccount });
      comp.ngOnInit();

      // WHEN
      comp.save();
      saveSubject.error('This is an error!');

      // THEN
      expect(bankAccountService.update).toHaveBeenCalled();
      expect(comp.previousState).not.toHaveBeenCalled();
    });

    it('should mark the fields the server refused', async () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      vi.spyOn(bankAccountFormService, 'getBankAccount').mockReturnValue({ id: null });
      vi.spyOn(bankAccountService, 'create').mockReturnValue(saveSubject);
      activatedRoute.data = of({ bankAccount: null });
      comp.ngOnInit();

      // WHEN
      const result = comp.save();
      saveSubject.error(
        new HttpErrorResponse({
          status: 400,
          error: {
            type: 'https://www.jhipster.tech/problem/constraint-violation',
            message: 'error.validation',
            fieldErrors: [
              { objectName: 'bankAccount', field: 'name', message: 'is refused', code: 'Refused' },
              { objectName: 'bankAccount', field: 'id', message: 'is refused', code: 'Refused' },
              { objectName: 'bankAccount', field: 'notAField', message: 'is refused', code: 'Refused' },
            ],
          },
        }),
      );

      // THEN
      expect(await result).toEqual([expect.objectContaining({ kind: 'server', message: 'is refused', fieldTree: comp.editForm.name })]);
    });

    it('should mark no field for an error without field errors', async () => {
      // GIVEN
      const saveSubject = new Subject<IBankAccount>();
      vi.spyOn(bankAccountFormService, 'getBankAccount').mockReturnValue({ id: null });
      vi.spyOn(bankAccountService, 'create').mockReturnValue(saveSubject);
      activatedRoute.data = of({ bankAccount: null });
      comp.ngOnInit();

      // WHEN
      const result = comp.save();
      saveSubject.error(new HttpErrorResponse({ status: 500, error: null }));

      // THEN
      expect(await result).toBeUndefined();
    });
  });
});
