import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, FormRoot, TreeValidationResult } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { Observable, tap } from 'rxjs';

import { AlertError } from 'app/shared/alert';
import { ServerError, toSubmissionResult } from 'app/shared/form';
import { TranslateDirective } from 'app/shared/language';
import { IBankAccount } from '../bank-account.model';
import { BankAccountService } from '../service/bank-account.service';

import { BankAccountFormService } from './bank-account-form.service';

@Component({
  selector: 'jhi-bank-account-update',
  templateUrl: './bank-account-update.html',
  imports: [TranslateDirective, FontAwesomeModule, AlertError, FormField, FormRoot, ServerError],
})
export class BankAccountUpdate implements OnInit {
  bankAccount: IBankAccount | null = null;

  private readonly bankAccountService = inject(BankAccountService);
  private readonly bankAccountFormService = inject(BankAccountFormService);
  private readonly activatedRoute = inject(ActivatedRoute);

  // eslint-disable-next-line @typescript-eslint/member-ordering
  readonly bankAccountModel = signal(this.bankAccountFormService.createBankAccountFormModel());
  // The properties showing the error of the server, which marks them invalid and leaves them out of the alert.
  // eslint-disable-next-line @typescript-eslint/member-ordering
  readonly serverErrorFields = ['name', 'balance'] as const;

  // A submit marks the fields as touched and sends nothing while the form is invalid.
  // eslint-disable-next-line @typescript-eslint/member-ordering
  readonly editForm = this.bankAccountFormService.createBankAccountForm(this.bankAccountModel, {
    submission: { action: () => this.save() },
  });

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ bankAccount }) => {
      this.bankAccount = bankAccount;
      if (bankAccount) {
        this.updateForm(bankAccount);
      }
    });
  }

  previousState(): void {
    globalThis.history.back();
  }

  save(): Promise<TreeValidationResult> {
    const bankAccount = this.bankAccountFormService.getBankAccount(this.bankAccountModel());
    if (bankAccount.id === null) {
      return this.subscribeToSaveResponse(this.bankAccountService.create(bankAccount));
    }
    return this.subscribeToSaveResponse(this.bankAccountService.update(bankAccount));
  }

  private subscribeToSaveResponse(result: Observable<IBankAccount | null>): Promise<TreeValidationResult> {
    return toSubmissionResult(
      this.editForm,
      this.serverErrorFields,
      result.pipe(tap({ next: () => this.onSaveSuccess(), error: () => this.onSaveError() })),
    );
  }

  private onSaveSuccess(): void {
    this.previousState();
  }

  private onSaveError(): void {
    // API for inheritance.
  }

  private updateForm(bankAccount: IBankAccount): void {
    this.bankAccount = bankAccount;
    this.bankAccountModel.set(this.bankAccountFormService.createBankAccountFormModel(bankAccount));
  }
}
