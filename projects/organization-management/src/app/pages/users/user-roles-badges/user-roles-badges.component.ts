import { ChangeDetectionStrategy, Component, OnChanges, input } from '@angular/core';
import { Observable } from 'rxjs';

import { OrganizationManagementFacade } from '../../../facades/organization-management.facade';
import { B2bRole } from '../../../models/b2b-role/b2b-role.model';

@Component({
  selector: 'ish-user-roles-badges',
  standalone: false,
  templateUrl: './user-roles-badges.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserRolesBadgesComponent implements OnChanges {
  readonly roleIDs = input.required<string[]>();

  roles$: Observable<B2bRole[]>;

  constructor(private facade: OrganizationManagementFacade) {}

  ngOnChanges() {
    const roleIDs = this.roleIDs();
    if (roleIDs) {
      this.roles$ = this.facade.roles$(roleIDs);
    }
  }
}
